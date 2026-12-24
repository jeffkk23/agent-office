"""AI COO Resource Advisor — supports local Ollama/LM Studio, any OpenAI-compatible API,
custom user prompts, and a zero-dependency instant rules fallback."""
from __future__ import annotations

import json
import re
import time
import urllib.request
from typing import Any, Dict, List, Optional, Tuple

from .config import DEFAULT_PROMPTS, tier_profile


def compute_capacity(snapshot: Dict[str, Any]) -> Dict[str, Any]:
    m = snapshot.get("machine") or {}
    staff = snapshot.get("staff") or []
    models = [o for o in staff if o.get("kind") == "model"]
    agents = [o for o in staff if o.get("kind") != "model"]

    weights = round(sum(float(o.get("gb") or 0) for o in models), 1)
    wired = m.get("wired")
    if m.get("unified", True):
        gpu_used = round(max(float(wired or 0), weights), 1)
    else:
        gpu_used = round(float(wired) if wired is not None else weights, 1)

    ram = float(m.get("ram") or 16.0)
    gpu_safe = float(m.get("gpu_safe") or round(ram * 0.68, 1))
    gpu_limit = float(m.get("gpu_limit") or round(ram * 0.75, 1))
    ram_avail = float(m.get("avail") if m.get("avail") is not None else max(0.0, ram - float(m.get("used") or 0)))
    ram_used = float(m.get("used") if m.get("used") is not None else max(0.0, ram - ram_avail))
    ram_pct = min(100, round(ram_used / max(ram, 1.0) * 100))
    pressure = int(m.get("pressure") or 1)

    ram_reserve = min(32.0, max(2.0, round(ram * 0.12, 1)))
    raw_gpu_avail = max(0.0, gpu_safe - gpu_used)
    # On unified memory (Apple Silicon), real available system RAM is a hard ceiling
    if m.get("unified", True):
        gpu_avail = round(max(0.0, min(raw_gpu_avail, max(0.0, ram_avail - ram_reserve))), 1)
    else:
        gpu_avail = round(raw_gpu_avail, 1)
    gpu_pct = min(100, round(gpu_used / max(gpu_safe, 1.0) * 100))

    tier = tier_profile(gpu_safe, bool(m.get("unified", True)))
    # Never recommend adding models when memory pressure is elevated/critical or RAM is nearly full
    if pressure >= 2 or ram_pct >= 88:
        small_cap = 0
        large_cap = 0
    else:
        small_cap = int(gpu_avail // tier["small_gb"])
        large_cap = int(gpu_avail // tier["large_gb"])

    cores = int(m.get("cores") or 8)
    cpu = float(m.get("cpu") or 0.0)
    free_agents = 0 if (pressure >= 2 or ram_pct >= 88) else max(
        0,
        int(
            min(
                max(0.0, ram_avail - ram_reserve) / 2.0,
                max(0.0, (0.8 - cpu / 100.0) * cores) / 0.5,
            )
        ),
    )

    slots_total = sum(int(o.get("slots") or 0) for o in models)
    slots_free = sum(int(o.get("slots") or 0) for o in models if o.get("state") == "idle")

    return {
        "ram": round(ram, 1),
        "ram_used": round(ram_used, 1),
        "ram_avail": round(ram_avail, 1),
        "ram_pct": ram_pct,
        "gpu_used": gpu_used,
        "gpu_safe": gpu_safe,
        "gpu_limit": gpu_limit,
        "gpu_avail": gpu_avail,
        "gpu_pct": gpu_pct,
        "weights": weights,
        "tier": tier,
        "small_cap": small_cap,
        "large_cap": large_cap,
        "free_agents": free_agents,
        "slots_total": slots_total,
        "slots_free": slots_free,
        "models_count": len(models),
        "agents_count": len(agents),
    }


def build_rule_advice(snapshot: Dict[str, Any], lang: str = "zh") -> Dict[str, Any]:
    """Deterministic zero-API-cost COO + Memory Doctor diagnosis."""
    m = snapshot.get("machine") or {}
    staff = snapshot.get("staff") or []
    cap = compute_capacity(snapshot)
    tier = cap["tier"]
    cpu = float(m.get("cpu") or 0.0)
    gpu = m.get("gpu")
    pressure = int(m.get("pressure") or 1)
    models = [o for o in staff if o.get("kind") == "model"]
    busy = [o for o in staff if o.get("state") in ("busy", "loading", "waiting")]
    now = float(snapshot.get("at") or time.time())

    # Detect idle heavy models (>10 min untouched while memory is tight)
    idle_hogs = [
        o
        for o in models
        if o.get("state") == "idle"
        and float(o.get("gb") or 0) >= max(4.0, cap["gpu_safe"] * 0.18)
        and o.get("last")
        and (now - float(o["last"])) > 600
    ]
    tight = cap["gpu_pct"] >= 80 or cap["ram_pct"] >= 82 or pressure >= 2
    idle_all = len(busy) == 0 and cpu < 12 and (gpu is None or gpu < 12)

    unload_hint_zh = ""
    unload_hint_en = ""
    if idle_hogs:
        top_hog = sorted(idle_hogs, key=lambda x: -float(x.get("gb") or 0))[0]
        cmd = (
            f"ollama stop {top_hog.get('model_id')}"
            if top_hog.get("engine") == "ollama"
            else f"lms unload {top_hog.get('model_id')}"
        )
        unload_hint_zh = f"检测到闲置大胃王 {top_hog['title']} ({top_hog.get('gb')}G)，可立刻运行 `{cmd}` 释放显存。"
        unload_hint_en = f"Idle heavy model {top_hog['title']} ({top_hog.get('gb')}G) detected — run `{cmd}` to reclaim VRAM."

    if lang == "en":
        if tight:
            badge = "Memory Tight · Guard Active"
            score = 54
            summary = f"Memory pressure is high ({cap['ram_pct']}% RAM, {cap['gpu_pct']}% GPU safe budget). Trim idle models before adding agents."
        elif idle_all:
            badge = "Underutilized · Ready for Load"
            score = 72
            summary = f"{round(100 - cpu)}% CPU idle with {cap['gpu_avail']} GiB safe VRAM spare — great headroom to add models or scheduled agents."
        else:
            badge = "Healthy · Room to Scale"
            score = 86
            summary = f"{len(busy)} active workers running smoothly. You can safely add +{cap['small_cap']} {tier['small_label']} models or +{cap['free_agents']} agents."

        p1 = (
            f"CPU {cpu}%, GPU {gpu if gpu is not None else 'N/A'}%, Real RAM {cap['ram_used']}/{cap['ram']} GiB "
            f"(available {cap['ram_avail']} GiB). "
            + ("Approaching OOM/swap risk — stop stacking models." if tight else "Compute headroom is healthy and not bottlenecked.")
        )
        p2 = (
            f"Loaded {cap['models_count']} models locking {cap['gpu_used']}/{cap['gpu_safe']} GiB safe VRAM "
            f"({cap['gpu_avail']} GiB left). {unload_hint_en} {tier['recommended_en']}"
        ).strip()
        p3 = (
            f"Expansion budget: +{cap['small_cap']}× {tier['small_label']} or +{cap['large_cap']}× {tier['large_label']} models, "
            f"and ~+{cap['free_agents']} lightweight agents. "
            + (
                "Switch heavy models to Q4_K_M / MLX 4-bit and cap context at 8k–16k to stop swap thrashing."
                if tight
                else "Feed overnight batch scripts, code reviewers, or automated digest bots to turn idle cores into daily output."
            )
        )
        return {
            "badge": badge,
            "score": score,
            "summary": summary,
            "points": [
                {"title": "Saturation & Bottleneck", "text": p1},
                {"title": "Best Memory & Model Plan", "text": p2},
                {"title": "Headroom & Next Action", "text": p3},
            ],
        }

    # Chinese default
    if tight:
        badge = "内存吃紧 · 防爆预警"
        score = 54
        summary = f"真实内存已用 {cap['ram_pct']}%、GPU 占安全线 {cap['gpu_pct']}%，继续加模型或 Agent 极易触发卡顿与交换内存。"
    elif idle_all:
        badge = "产能空转 · 明显不饱和"
        score = 72
        summary = f"CPU 闲置 {round(100 - cpu)}%、安全显存还剩 {cap['gpu_avail']} GiB——底座很稳，最缺的是持续喂进来的自动化任务。"
    else:
        badge = "运转健康 · 仍有扩容空间"
        score = 86
        summary = f"当前 {len(busy)} 位员工在线作业，还可安全扩招 +{cap['small_cap']} 个 {tier['small_label']} 模型或 +{cap['free_agents']} 位后台员工。"

    p1 = (
        f"CPU {cpu}%、GPU {f'{gpu}%' if gpu is not None else '未采集'}，真实内存 {cap['ram_used']}/{cap['ram']} GiB（可用 {cap['ram_avail']} GiB）。"
        + ("已逼近内存安全红线，建议立刻瘦身常驻模型防卡死。" if tight else "当前没有算力卡脖子，硬件余量充裕。")
    )
    p2 = (
        f"已常驻 {cap['models_count']} 个模型锁 {cap['gpu_used']}/{cap['gpu_safe']} GiB 显存（剩 {cap['gpu_avail']} GiB）。"
        f"{unload_hint_zh}{tier['recommended_zh']}"
    )
    p3 = (
        f"按当前余量还可加 +{cap['small_cap']} 个 {tier['small_label']} 或 +{cap['large_cap']} 个 {tier['large_label']} 模型，业务工位可再扩 ~{cap['free_agents']} 席。"
        + (
            "内存紧张时优先切 Q4_K_M / MLX 4-bit 量化并把上下文锁在 8k–16k，立马省出 30%–50% 显存。"
            if tight
            else "最划算的提效方式是把定时摘要、代码巡检或夜间批处理接进来，让闲置算力自己干活。"
        )
    )
    return {
        "badge": badge,
        "score": score,
        "summary": summary,
        "points": [
            {"title": "团队利用率与瓶颈", "text": p1},
            {"title": "当前内存最优配比方案", "text": p2},
            {"title": "扩容预算与下一步动作", "text": p3},
        ],
    }


def _resolve_llm_target(
    snapshot: Dict[str, Any], ai_cfg: Dict[str, Any]
) -> Optional[Tuple[str, str, str, str]]:
    """Return (endpoint_url, api_key, model_id, display_name) or None."""
    provider = str(ai_cfg.get("provider") or "auto").lower()
    if provider == "rules":
        return None

    # Only call external OpenAI-compatible API when user explicitly selects provider == "openai"
    if provider == "openai":
        base = str(ai_cfg.get("base_url") or "https://api.openai.com/v1").rstrip("/")
        if not base.endswith("/chat/completions"):
            if not base.endswith("/v1"):
                base += "/v1"
            url = base + "/chat/completions"
        else:
            url = base
        model = str(ai_cfg.get("model") or "gpt-4o-mini").strip()
        key = str(ai_cfg.get("api_key") or "").strip()
        if not key and "127.0.0.1" not in url and "localhost" not in url:
            return None
        return (url, key, model, f"{model} (API)")

    # For remote SSH snapshots, never mistakenly call the monitoring laptop's localhost LLM
    if str(snapshot.get("route") or "").startswith("ssh:"):
        return None

    # Auto-detect local idle model from snapshot (zero cloud cost!)
    models = [o for o in (snapshot.get("staff") or []) if o.get("kind") == "model"]
    # Prefer idle non-embedding models
    candidates = [
        o
        for o in models
        if "embed" not in str(o.get("model_id") or o.get("id")).lower()
        and o.get("engine") in ("ollama", "lmstudio")
    ]
    candidates.sort(key=lambda o: (0 if o.get("state") == "idle" else 1, float(o.get("gb") or 99)))
    if not candidates:
        return None

    pick = candidates[0]
    mid = str(pick.get("model_id") or pick.get("id"))
    if pick.get("engine") == "ollama":
        return ("http://127.0.0.1:11434/v1/chat/completions", "", mid, f"{mid} (Ollama)")
    return ("http://127.0.0.1:1234/v1/chat/completions", "", mid, f"{mid} (LM Studio)")


def build_user_context(
    snapshot: Dict[str, Any], lang: str, history_summary: Optional[Dict[str, Any]] = None
) -> str:
    m = snapshot.get("machine") or {}
    staff = snapshot.get("staff") or []
    cap = compute_capacity(snapshot)
    tier = cap["tier"]
    models = [o for o in staff if o.get("kind") == "model"]
    agents = [o for o in staff if o.get("kind") != "model"]
    busy = [o for o in staff if o.get("state") in ("busy", "loading")]
    waiting = [o for o in staff if o.get("state") == "waiting"]

    m_txt = "; ".join(
        f"{o.get('title')} ({o.get('detail')}, {o.get('gb')}G, slots={o.get('slots') or 1}, state={o.get('state')})"
        for o in models
    ) or "None loaded"
    a_txt = "; ".join(
        f"{o.get('title')} ({o.get('detail')}, state={o.get('state')}, cpu={o.get('cpu') or 0}%)"
        for o in agents
    ) or "None detected"

    hist_txt = ""
    if history_summary and history_summary.get("samples", 0) >= 3:
        zombies = [
            f"{x['model_id']} ({x['gb']}G, idle {x['idle_min']}m, busy {x['busy_ratio']}%)"
            for x in (history_summary.get("models") or [])
            if x.get("busy_ratio", 0) < 5 and x.get("gb", 0) >= 3.0
        ][:3]
        hist_txt = (
            f"\n24h Time-Series Blackbox ({history_summary['samples']} samples): "
            f"avg CPU {history_summary['avg_cpu']}%, peak CPU {history_summary['peak_cpu']}%, "
            f"peak RAM {history_summary['peak_ram_pct']}%, memory pressure incidents={history_summary['pressure_incidents']}. "
            + (f"Low-use heavy models: {'; '.join(zombies)}." if zombies else "")
        )

    lang_instruction = (
        "Output all JSON string values in concise, punchy Simplified Chinese."
        if lang == "zh"
        else "Output all JSON string values in concise, punchy English."
    )
    return (
        f"Hardware: {m.get('chip')} ({m.get('os')}), {m.get('cores')} CPU cores, {cap['ram']} GiB RAM "
        f"({'Apple Unified Memory' if m.get('unified') else m.get('gpu_name')}).\n"
        f"Live Load: CPU {m.get('cpu')}%, GPU {m.get('gpu')}%, Real RAM {cap['ram_used']}/{cap['ram']} GiB "
        f"(available {cap['ram_avail']} GiB, memory pressure level={m.get('pressure')}).\n"
        f"GPU VRAM Budget: used {cap['gpu_used']} / safe {cap['gpu_safe']} GiB (hard limit {cap['gpu_limit']} GiB), "
        f"spare {cap['gpu_avail']} GiB (fits +{cap['small_cap']}x {tier['small_label']} or +{cap['large_cap']}x {tier['large_label']}).\n"
        f"Concurrency: {cap['slots_free']}/{cap['slots_total']} model slots idle. Busy workers: {len(busy)}/{len(staff)}. Waiting human approval: {len(waiting)}.\n"
        f"Loaded Local Models ({len(models)}): {m_txt}\n"
        f"Active Agents & Scripts ({len(agents)}): {a_txt}\n"
        f"Additional Agent Headroom: ~+{cap['free_agents']} lightweight agents.{hist_txt}\n"
        f"{lang_instruction}"
    )


def run_coo_advice(
    snapshot: Dict[str, Any],
    ai_cfg: Dict[str, Any],
    lang: str = "zh",
    history_summary: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """Run AI COO review via configured API / local model, or gracefully return instant rules."""
    t0 = time.time()
    target = _resolve_llm_target(snapshot, ai_cfg)
    if not target:
        return {
            "status": "ready",
            "mode": "rules",
            "model_full": "Built-in Memory & Capacity Engine" if lang == "en" else "内置算力防爆引擎（免 API）",
            "data": build_rule_advice(snapshot, lang=lang),
            "at": time.time(),
            "elapsed": round(time.time() - t0, 2),
            "error": "",
        }

    url, api_key, model_id, display = target
    preset_key = str(ai_cfg.get("preset") or "coo")
    custom_prompt = str(ai_cfg.get("custom_prompt") or "").strip()
    system_prompt = custom_prompt or DEFAULT_PROMPTS.get(preset_key, DEFAULT_PROMPTS["coo"])["prompt"]
    user_prompt = build_user_context(snapshot, lang=lang, history_summary=history_summary)

    payload = json.dumps(
        {
            "model": model_id,
            "temperature": 0.4,
            "max_tokens": 1400,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
        },
        ensure_ascii=False,
    ).encode("utf-8")

    headers = {"Content-Type": "application/json", "Accept": "application/json"}
    if api_key:
        headers["Authorization"] = f"Bearer {api_key}"

    try:
        req = urllib.request.Request(url, data=payload, headers=headers, method="POST")
        # Bypass system proxy for localhost local LLM endpoints
        if "127.0.0.1" in url or "localhost" in url:
            opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
            resp_ctx = opener.open(req, timeout=45)
        else:
            resp_ctx = urllib.request.urlopen(req, timeout=45)
        with resp_ctx as r:
            res = json.loads(r.read().decode("utf-8", "replace"))
        msg = res["choices"][0]["message"]
        raw = str(msg.get("content") or "").strip()
        raw = re.sub(r"<think>[\s\S]*?</think>", "", raw).strip()
        m = re.search(r"\{[\s\S]*\}", raw)
        if not m:
            raise ValueError("Model did not return valid JSON")
        parsed = json.loads(m.group(0))
        if not isinstance(parsed.get("points"), list):
            raise ValueError("Missing 'points' list in JSON")
        return {
            "status": "ready",
            "mode": "llm",
            "model_full": display,
            "data": parsed,
            "at": time.time(),
            "elapsed": round(time.time() - t0, 1),
            "error": "",
        }
    except Exception as exc:
        return {
            "status": "ready",
            "mode": "rules_fallback",
            "model_full": "Built-in Engine (Fallback)" if lang == "en" else "内置算力引擎（API 暂不可达）",
            "data": build_rule_advice(snapshot, lang=lang),
            "at": time.time(),
            "elapsed": round(time.time() - t0, 1),
            "error": f"{type(exc).__name__}: {str(exc)[:80]}",
        }
