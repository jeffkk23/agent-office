"""Local LLM Inference Physics Engine — zero-dependency VRAM, KV-Cache & token/s estimator.

Models real Transformer memory math including GQA, Hybrid Sliding-Window Attention
(Gemma 4), DeepSeek MLA (kv_lora_rank + qk_rope_head_dim), and MoE active parameters.
Units: Memory sizes in GiB (2^30); memory bandwidth & active weights in decimal GB (10^9)
to match official vendor GB/s ratings without the 7.37% GiB/GB mismatch.
"""
from __future__ import annotations

import re
from typing import Any, Dict, List

MODEL_CATALOG: List[Dict[str, Any]] = [
    {"id": "qwen3-4b", "name": "Qwen3 4B", "params_b": 4.0, "active_b": 4.0, "layers": 36, "kv_heads": 8, "head_dim": 128, "tier": "compact"},
    {"id": "llama3.3-8b", "name": "Llama 3.3 / 3.1 8B", "params_b": 8.0, "active_b": 8.0, "layers": 32, "kv_heads": 8, "head_dim": 128, "tier": "laptop"},
    {"id": "qwen3-8b", "name": "Qwen3 8B", "params_b": 8.2, "active_b": 8.2, "layers": 36, "kv_heads": 8, "head_dim": 128, "tier": "laptop"},
    {"id": "deepseek-r1-14b", "name": "DeepSeek-R1 14B", "params_b": 14.8, "active_b": 14.8, "layers": 48, "kv_heads": 8, "head_dim": 128, "tier": "laptop"},
    # Gemma 4 31B hybrid attention: 50 sliding-window layers (window=1024) + 12 global full-context layers
    {"id": "gemma4-31b", "name": "Gemma 4 31B (Hybrid SWA)", "params_b": 31.0, "active_b": 31.0, "layers": 62, "global_layers": 12, "swa_layers": 50, "swa_window": 1024, "kv_heads": 16, "head_dim": 128, "tier": "workstation"},
    {"id": "qwen3-32b", "name": "Qwen3 32B", "params_b": 32.8, "active_b": 32.8, "layers": 64, "kv_heads": 8, "head_dim": 128, "tier": "workstation"},
    {"id": "qwen3-30b-a3b", "name": "Qwen3 30B-A3B (MoE)", "params_b": 30.5, "active_b": 3.3, "layers": 48, "kv_heads": 4, "head_dim": 128, "tier": "workstation"},
    {"id": "llama3.3-70b", "name": "Llama 3.3 70B", "params_b": 70.6, "active_b": 70.6, "layers": 80, "kv_heads": 8, "head_dim": 128, "tier": "studio"},
    {"id": "qwen3-235b-a22b", "name": "Qwen3 235B-A22B (MoE)", "params_b": 235.0, "active_b": 22.0, "layers": 94, "kv_heads": 4, "head_dim": 128, "tier": "studio"},
    # DeepSeek-R1 671B MLA: 61 layers, kv_lora_rank=512 + qk_rope_head_dim=64 => 576 cached scalars/token/layer
    {"id": "deepseek-r1-671b", "name": "DeepSeek-R1 671B (MLA MoE)", "params_b": 671.0, "active_b": 37.0, "layers": 61, "mla_dim": 576, "tier": "studio"},
]

QUANT_BITS: Dict[str, float] = {
    "Q4_K_M": 4.85,
    "MLX-4bit": 4.50,
    "Q6_K": 6.56,
    "Q8_0": 8.50,
    "BF16": 16.0,
}

KV_BYTES: Dict[str, float] = {
    "FP16": 2.0,
    "Q8_0": 1.06,
    "Q4_0": 0.56,
}

BANDWIDTH_RULES = [
    (r"h100", 3350.0),
    (r"a100", 1935.0),
    (r"5090", 1792.0),
    (r"4090", 1008.0),
    (r"3090", 936.0),
    (r"m4\s*ultra", 819.0),
    (r"m[1-3]\s*ultra", 800.0),
    (r"4080", 717.0),
    (r"m4\s*max", 546.0),
    (r"4070", 504.0),
    (r"m[1-3]\s*max", 400.0),
    (r"3060", 360.0),
    (r"m4\s*pro", 273.0),
    (r"m[1-3]\s*pro", 200.0),
    (r"m4\b", 120.0),
    (r"m[23]\b", 100.0),
    (r"m1\b", 68.0),
]


def detect_bandwidth_gbs(chip: str, gpu_name: str = "") -> float:
    text = f"{chip} {gpu_name}".lower()
    for pat, bw in BANDWIDTH_RULES:
        if re.search(pat, text):
            return bw
    return 55.0


def _kv_cache_gib(spec: Dict[str, Any], ctx: int, par: int, kv_b: float) -> float:
    if spec.get("mla_dim"):
        # Multi-Head Latent Attention stores compressed latent + RoPE dim per token per layer
        return (spec["layers"] * spec["mla_dim"] * ctx * par * kv_b) / (2**30)
    if spec.get("swa_layers"):
        # Hybrid Sliding-Window Attention: SWA layers cap tokens at swa_window
        swa_ctx = min(ctx, int(spec.get("swa_window", 1024)))
        per_tok_layer = 2.0 * spec["kv_heads"] * spec["head_dim"] * kv_b
        total_bytes = (
            spec["global_layers"] * ctx + spec["swa_layers"] * swa_ctx
        ) * per_tok_layer * par
        return total_bytes / (2**30)
    return (2.0 * spec["layers"] * spec["kv_heads"] * spec["head_dim"] * ctx * par * kv_b) / (2**30)


def simulate_model_fit(
    model_id: str,
    quant: str = "Q4_K_M",
    context_k: int = 16,
    slots: int = 2,
    kv_quant: str = "FP16",
    avail_vram_gb: float = 16.0,
    chip: str = "",
    gpu_name: str = "",
) -> Dict[str, Any]:
    """Simulate exact VRAM footprint (GiB) and memory-bandwidth decode speed (tok/s)."""
    spec = next((m for m in MODEL_CATALOG if m["id"] == model_id), MODEL_CATALOG[2])
    bits = QUANT_BITS.get(quant, 4.85)
    kv_b = KV_BYTES.get(kv_quant, 2.0)
    ctx = max(2048, min(262144, int(context_k) * 1024))
    par = max(1, min(16, int(slots)))

    weights_gib = (spec["params_b"] * 1e9 * (bits / 8.0)) / (2**30)
    kv_gib = _kv_cache_gib(spec, ctx, par, kv_b)
    overhead_gib = max(0.35, weights_gib * 0.055)
    total_gib = weights_gib + kv_gib + overhead_gib

    # Match decimal GB/s memory bandwidth against decimal GB of active weights read per token
    bw_gbs = detect_bandwidth_gbs(chip, gpu_name)
    active_gb_decimal = spec["active_b"] * (bits / 8.0)
    est_tps = round(min(220.0, (bw_gbs * 0.72) / max(active_gb_decimal, 0.25)), 1)

    headroom_after = round(avail_vram_gb - total_gib, 1)
    if headroom_after >= 2.0:
        verdict = "fits"
    elif headroom_after >= 0.0:
        verdict = "tight"
    else:
        verdict = "oom"

    return {
        "model": spec["name"],
        "model_id": spec["id"],
        "quant": quant,
        "context_k": int(context_k),
        "slots": par,
        "kv_quant": kv_quant,
        "weights_gb": round(weights_gib, 2),
        "kv_cache_gb": round(kv_gib, 2),
        "overhead_gb": round(overhead_gib, 2),
        "total_gb": round(total_gib, 2),
        "avail_before_gb": round(avail_vram_gb, 1),
        "headroom_after_gb": headroom_after,
        "bandwidth_gbs": bw_gbs,
        "est_tok_s": est_tps,
        "verdict": verdict,
    }
