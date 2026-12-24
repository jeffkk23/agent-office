"""Configuration, prompt templates, and local persistence for Agent Office."""
from __future__ import annotations

import json
import os
from pathlib import Path
from typing import Any, Dict, List

DEFAULT_PROMPTS: Dict[str, Dict[str, str]] = {
    "coo": {
        "name_zh": "AI 首席运营官 (默认)",
        "name_en": "AI Chief Operating Officer (Default)",
        "prompt": (
            "You are the pragmatic Chief Operating Officer (COO) of a one-person AI studio running on this machine. "
            "Be sharp, concise, and strictly grounded in the real hardware and agent metrics provided—no fluff or generic praise. "
            "Answer four concrete questions for the owner:\n"
            "1. Saturation & Bottleneck: Is this machine underutilized, balanced, or nearing memory/VRAM saturation?\n"
            "2. Memory & Roster Optimization: Based on the exact RAM/VRAM available, how should models be arranged to get the best quality per GB? Flag idle memory hogs or overlapping models.\n"
            "3. Expansion Headroom: Exactly how many additional local models or background agents can be safely added right now?\n"
            "4. Next High-Leverage Move: What specific workload, quantization change, or scheduled automation will unlock the most value?\n"
            "Respond strictly in valid JSON (no markdown fence) matching:\n"
            '{"badge":"short 3-6 word verdict","score":78,"summary":"one punchy headline (<= 110 chars)",'
            '"points":['
            '{"title":"Saturation & Bottleneck","text":"concise diagnosis with exact numbers"},'
            '{"title":"Best Memory & Model Plan","text":"exact advice on what to keep/unload/swap for this RAM size"},'
            '{"title":"Headroom & Next Action","text":"concrete next step to boost real output"}'
            ']}'
        ),
    },
    "memory_doctor": {
        "name_zh": "Mac / PC 内存防爆医生",
        "name_en": "Memory Guard & OOM Doctor",
        "prompt": (
            "You are a ruthless Local LLM Memory Optimization Engineer specializing in Apple Silicon Unified Memory and consumer GPUs (16GB-64GB). "
            "Focus completely on preventing OOM, swap thrashing, and wasted VRAM:\n"
            "1. Identify any loaded models that are idle or oversized for this machine's safe GPU budget.\n"
            "2. Recommend the single best memory-to-intelligence model lineup for this exact RAM/VRAM tier (specify exact parameter sizes & quantization like Q4_K_M / MLX 4-bit / KV cache tuning).\n"
            "3. Give clear unload/swap commands (ollama stop / lms unload) or concurrency caps if pressure is high.\n"
            "Respond strictly in valid JSON (no markdown fence) matching:\n"
            '{"badge":"short 3-6 word status","score":72,"summary":"one clear memory verdict",'
            '"points":['
            '{"title":"Memory Pressure Diagnosis","text":"exact RAM/VRAM pressure & swap risk"},'
            '{"title":"Optimal Lineup for This RAM","text":"best model combination for this hardware tier"},'
            '{"title":"Immediate Cleanup Actions","text":"specific models to unload or settings to tune"}'
            ']}'
        ),
    },
    "throughput": {
        "name_zh": "算力压榨教练 (大内存/多卡)",
        "name_en": "Throughput Maximizer (High RAM / Multi-GPU)",
        "prompt": (
            "You are an AI Infrastructure Efficiency Coach helping an owner get maximum ROI from an idle high-memory workstation (64GB-512GB Mac Studio or multi-GPU server). "
            "Identify wasted CPU cores, idle GPU VRAM, and unused concurrency slots. Propose concrete batch pipelines, overnight agent jobs, or model upgrades (e.g. upgrading from 30B to 70B/120B). "
            "Respond strictly in valid JSON (no markdown fence) matching:\n"
            '{"badge":"short 3-6 word verdict","score":68,"summary":"one sharp ROI headline",'
            '"points":['
            '{"title":"Idle Capacity Audit","text":"quantify unused cores, VRAM, and request slots"},'
            '{"title":"Model Tier Upgrade Path","text":"how to upgrade local intelligence with spare VRAM"},'
            '{"title":"Overnight & Batch Playbook","text":"concrete always-on workflows to saturate idle compute"}'
            ']}'
        ),
    },
}


def default_config() -> Dict[str, Any]:
    return {
        "office_name": "Agent Office",
        "language": "auto",  # auto | zh | en
        "privacy_mode": False,
        "ai_coo": {
            "enabled": True,
            "provider": "auto",  # auto | ollama | lmstudio | openai | rules
            "base_url": "",
            "api_key": "",
            "model": "",
            "preset": "coo",
            "custom_prompt": "",
            "auto_interval_min": 0,  # 0 = on startup + manual; 15 / 60 = periodic
        },
        "custom_agents": [],
    }


def _deep_merge(base: Dict[str, Any], override: Dict[str, Any]) -> Dict[str, Any]:
    out = dict(base)
    for k, v in (override or {}).items():
        if isinstance(v, dict) and isinstance(out.get(k), dict):
            out[k] = _deep_merge(out[k], v)
        else:
            out[k] = v
    return out


class ConfigStore:
    """Loads/saves local config safely without ever touching tracked git files."""

    def __init__(self, root: Path) -> None:
        self.root = root
        self.config_path = root / "config.local.json"
        self.agents_path = root / "agents.json"

    def _load_disk_only(self) -> Dict[str, Any]:
        cfg = default_config()
        if self.config_path.is_file():
            try:
                raw = json.loads(self.config_path.read_text(encoding="utf-8"))
                cfg = _deep_merge(cfg, raw)
            except Exception:
                pass
        return cfg

    def load(self) -> Dict[str, Any]:
        cfg = self._load_disk_only()
        # Optional env overrides for headless / Docker / CI usage (never persisted to disk)
        if os.environ.get("AGENT_OFFICE_API_URL"):
            cfg["ai_coo"]["base_url"] = os.environ["AGENT_OFFICE_API_URL"]
            if cfg["ai_coo"]["provider"] == "auto":
                cfg["ai_coo"]["provider"] = "openai"
        if os.environ.get("AGENT_OFFICE_API_KEY"):
            cfg["ai_coo"]["api_key"] = os.environ["AGENT_OFFICE_API_KEY"]
        if os.environ.get("AGENT_OFFICE_MODEL"):
            cfg["ai_coo"]["model"] = os.environ["AGENT_OFFICE_MODEL"]

        # Merge optional agents.json
        if self.agents_path.is_file():
            try:
                agents_raw = json.loads(self.agents_path.read_text(encoding="utf-8"))
                if isinstance(agents_raw, list):
                    cfg["custom_agents"] = agents_raw
                elif isinstance(agents_raw, dict) and isinstance(agents_raw.get("agents"), list):
                    cfg["custom_agents"] = agents_raw["agents"]
            except Exception:
                pass
        return cfg

    def save(self, patch: Dict[str, Any]) -> Dict[str, Any]:
        current = self._load_disk_only()
        # Preserve existing disk api_key when UI sends masked sentinel
        if isinstance(patch.get("ai_coo"), dict):
            sent_key = patch["ai_coo"].get("api_key")
            if sent_key == "__KEEP__":
                patch = dict(patch)
                patch["ai_coo"] = dict(patch["ai_coo"])
                patch["ai_coo"]["api_key"] = current["ai_coo"].get("api_key", "")
        merged = _deep_merge(current, patch)
        self.config_path.write_text(
            json.dumps(merged, indent=2, ensure_ascii=False), encoding="utf-8"
        )
        return self.load()

    def public_view(self) -> Dict[str, Any]:
        """Config safe to expose to the local browser UI (never returns raw API key)."""
        cfg = self.load()
        ai = dict(cfg["ai_coo"])
        has_key = bool(ai.get("api_key"))
        ai["has_api_key"] = has_key
        ai["api_key"] = "__KEEP__" if has_key else ""
        cfg["ai_coo"] = ai
        cfg["prompt_presets"] = DEFAULT_PROMPTS
        return cfg


def tier_profile(gpu_safe_gb: float, unified: bool = True) -> Dict[str, Any]:
    """Return smart model-slot sizing tiers adapted to the machine's actual RAM/VRAM."""
    if gpu_safe_gb <= 12:
        return {
            "tier": "compact",
            "small_label": "3B",
            "small_gb": 2.4,
            "large_label": "7B",
            "large_gb": 5.2,
            "recommended_zh": "16GB 黄金配比：仅常驻 1 个 7B/8B (Q4_K_M) + 0.3G 向量模型，上下文锁 8k–16k，避免双模型常驻触发交换内存。",
            "recommended_en": "16GB sweet spot: keep 1× 7B/8B (Q4_K_M) + tiny embeddings, cap context at 8k–16k to avoid swap thrashing.",
        }
    if gpu_safe_gb <= 26:
        return {
            "tier": "laptop",
            "small_label": "7B",
            "small_gb": 5.2,
            "large_label": "14B",
            "large_gb": 10.0,
            "recommended_zh": "24–32GB 黄金配比：1 个 14B 主力推理 (Q4_K_M) + 1 个 7B 快答或按需切换，保留 ≥6GB 给编码 Agent 与 IDE。",
            "recommended_en": "24–32GB sweet spot: 1× 14B primary (Q4_K_M) + 1× 7B fast helper, keeping ≥6GB free for IDE & coding agents.",
        }
    if gpu_safe_gb <= 80:
        return {
            "tier": "workstation",
            "small_label": "14B",
            "small_gb": 10.5,
            "large_label": "32B",
            "large_gb": 22.0,
            "recommended_zh": "64–96GB 黄金配比：1 个 32B 主力推理 + 1 个 7B/8B 高并发快答 + 1 个向量模型，保留 ≥25% 给编码 Agent 与 IDE。",
            "recommended_en": "64–96GB sweet spot: 1× 32B reasoning + 1× 8B fast router + embeddings, reserving ≥25% RAM for coding agents.",
        }
    return {
        "tier": "studio",
        "small_label": "30B",
        "small_gb": 35.0,
        "large_label": "70B",
        "large_gb": 70.0,
        "recommended_zh": "128–512GB 工作室配比：旗舰推理 (70B–122B) + 30B 快答 + 向量模型分层常驻，把剩余显存和 CPU 留给夜间批处理管线。",
        "recommended_en": "128–512GB studio tier: pair a 70B–122B flagship with a 30B fast responder + embeddings, then saturate spare cores with batch jobs.",
    }
