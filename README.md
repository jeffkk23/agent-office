<div align="center">

<img src="web/favicon.svg" width="56" height="56" alt="Agent Office" />

# Agent Office

**A tiny virtual office for your local LLMs and coding agents.**

See who's working, who's waiting for approval, and what's eating your RAM.<br />
Python 3.9+ stdlib only. No Docker. No npm.

[English](README.md) · [简体中文](README.zh-CN.md) · Sibling projects: [Agent Ledger](https://github.com/jeffkk23/agent-ledger) · [Seat Zero](https://github.com/jeffkk23/seat-zero)

[![Live Demo](https://img.shields.io/badge/Try_Live_Demo-v2.0_No_Install-10b981?style=flat-square)](https://jeffkk23.github.io/agent-office/)
[![CI](https://github.com/jeffkk23/agent-office/actions/workflows/ci.yml/badge.svg)](https://github.com/jeffkk23/agent-office/actions/workflows/ci.yml)
[![Version](https://img.shields.io/badge/Release-v2.0.0-ea580c?style=flat-square)](#what-you-get)
[![Python 3.9+ Stdlib](https://img.shields.io/badge/Zero_Dependencies-Python_3.9+_Stdlib-0f2928?style=flat-square)](#quick-start)
[![License: MIT](https://img.shields.io/badge/License-MIT-334155?style=flat-square)](LICENSE)

<br />

<a href="https://jeffkk23.github.io/agent-office/">
  <img src="assets/demo-en.gif" alt="Agent Office live demo — idle models go to the lounge, active agents walk to their desks, and Claude Code raises a red flag when waiting for approval" width="100%" />
</a>

*Claude Code raises a red flag when it needs your approval. Idle models go to the lounge.*

</div>

---

## Why I built this

Running Ollama, LM Studio, Claude Code, Codex, and background scripts at the same time turns your machine into a mess of terminal tabs.

One afternoon I went for coffee, came back 20 minutes later, and found Claude Code still waiting for me to click **Allow** in a buried tab. Another day I loaded one model too many on a Mac and couldn't tell why everything slowed down — an idle 8B model was quietly holding 5 GB in the background.

I wanted one screen I could glance at and immediately see who is working, who is stuck waiting for me, and how much memory is actually left.

---

## Quick Start

### 1. Try the browser demo (no install)

**[Launch Live Demo →](https://jeffkk23.github.io/agent-office/)**

Switch between 4 simulated hardware presets:
- **512GB Mac Studio** — Heavy multi-model + multi-agent studio workload
- **16GB MacBook Air** — Memory Guard catching an idle `llama3.1:8b` at 88% RAM
- **64GB Mac mini** — Balanced 32B local LLM + coding agents
- **NVIDIA RTX 4090 (24GB)** — Dedicated VRAM + vLLM + ComfyUI

### 2. Run on your own machine (10 seconds)

Requires only **Python 3.9+**. No virtual environment or packages needed.

```bash
git clone https://github.com/jeffkk23/agent-office.git
cd agent-office

# macOS / Linux
python3 office.py

# Windows
python office.py
```

Common flags:

```bash
# Attach silent, non-blocking Claude Code hooks (live tool actions + red approval flags)
python3 office.py --install-hooks
python3 office.py --uninstall-hooks

# Monitor a remote Mac Studio or Linux GPU box over SSH (installs nothing remotely)
python3 office.py --ssh my-mac-studio

# Run the 4-preset interactive demo locally
python3 office.py --demo

# Use a custom port
python3 office.py --port 8080
```

---

## What you get

- **Live busy vs. idle floorplan.** Idle models and agents relax in the top lounge (cafe, sofa with a studio cat that wakes up under load, and study). Active ones walk to their desks and light up **orange** (working), **blue** (loading/queued), or **red** (waiting for approval).
- **New in v2.0 — GPU Full-Load War Mode (GPU ≥ 75%).** When a single heavy LLM or batch job pins your GPU at 90–100%, the office no longer looks half-empty: unused floor tiles dynamically transform into a **GPU Cooling Bay** (spinning desk fan + iced coffee + heat bar) and a **4-helper Support Squad** (`Feed Data`, `Parallel`, `Write Out`, `Cool GPU`) while 2 animated orange-cap runners shuttle iced coffee and data packets across the corridor with glowing power beams — without ever faking idle bot metrics. Drops back to a clean floorplan the moment GPU load subsides.
- **Approval alerts for Claude Code (`--install-hooks`).** Shows live tool actions (`Edit auth.ts`, `Bash pytest`) and flashes a red **APPROVE** badge with a browser tab alert and optional chime when Claude blocks on permission. Also checks read-only Claude Code / Codex session activity so agents waiting on streaming API responses stay visibly active even at <1% CPU.
- **Memory Guard & dynamic Open Desks.** Tracks usable RAM/VRAM from 16GB laptops to 512GB workstations, estimates how many extra local models or agents fit, flags long-idle memory hogs, and lets you safely unload them after confirmation.
- **VRAM & tok/s Estimator.** Estimate VRAM usage, KV-cache footprint, and decode speed for 10 popular open-weight presets (`Qwen3`, `DeepSeek-R1`, `Gemma 4`, `Llama 3.1 / 3.3`) across quantizations and context sizes before downloading.
- **Built-in resource advisor.** Works offline with zero API cost (deterministic rules + optional idle local model), or connect any OpenAI-compatible API with custom prompts to review bottlenecks over your local 7-day history.
- **Small touches.** `⌘K` / `Ctrl+K` command palette, optional synthesized mechanical keyboard sound that scales with active workers, EN/ZH language toggle, and a 2x privacy-safe PNG card for sharing your setup.

<p align="center">
  <img src="assets/hero-en.png" alt="Agent Office dashboard (512GB Mac Studio preset)" width="100%" />
</p>

<p align="center">
  <img src="assets/demo-tight-ram.png" alt="16GB MacBook Air Memory Guard alert" width="96%" />
</p>

---

## Plug in any script or bot in 1 line

```bash
# Walk to a desk and start working
curl -X POST http://127.0.0.1:18942/api/report \
  -H "Content-Type: application/json" \
  -d '{"id":"research-bot","title":"Research Bot","state":"busy","task":"Analyzing 20 papers"}'

# Return to the lounge when done
curl -X POST http://127.0.0.1:18942/api/report \
  -H "Content-Type: application/json" \
  -d '{"id":"research-bot","title":"Research Bot","state":"idle"}'
```

Windows PowerShell:

```powershell
Invoke-RestMethod -Method Post -Uri http://127.0.0.1:18942/api/report `
  -ContentType "application/json" `
  -Body '{"id":"research-bot","title":"Research Bot","state":"busy","task":"Analyzing 20 papers"}'
```

For persistent local daemons, copy `examples/agents.example.json` to `agents.json` (git-ignored).

---

## Under the hood

~5,700 lines of zero-dependency Python + vanilla JS. No analytics or phone-home.

<details>
<summary><strong>Technical details: memory accounting, VRAM estimation, 7-day SQLite & security</strong></summary>

- **macOS & GPU memory accounting:** Computes `Anonymous + Wired + Compressed` on macOS (matching Activity Monitor instead of raw `vm_stat Pages free`) and queries `nvidia-smi` on NVIDIA GPUs, with hardware guardrails from 16GB to 512GB.
- **Architecture-aware VRAM estimation (`agent_office/physics.py`):** Models GQA, Gemma 4 hybrid sliding-window attention (50 SWA + 12 global layers), DeepSeek-R1 MLA (`kv_lora_rank + qk_rope_head_dim`), MoE active parameters, KV quantization (`FP16 / Q8_0 / Q4_0`), and reference chip memory bandwidth (`M1–M4 Ultra`, `RTX 3060–5090`, `A100/H100`).
- **7-day local SQLite history (`agent_office/history.py`):** Logs local CPU, RAM, and per-model usage in `office_history.db` to power the 24h sparkline and idle-model audits.
- **Isolated, non-blocking hooks (`agent_office/hooks.py`):** Claude Code hooks run under `python -I`, preserve UTF-8 payloads across Windows/macOS/Linux, and silently exit `0` when Agent Office is closed.
- **Localhost security:** Binds `127.0.0.1` by default, enforces `Host` / `Origin` / `Sec-Fetch-Site` + JSON `Content-Type` CSRF checks on `POST` endpoints, never routes `auto` advisor mode to paid cloud APIs, stores user-configured API keys locally in git-ignored `config.local.json` (plaintext on disk, masked in the UI; env-var keys are never written to disk), and runs local `ollama stop` / `lms unload` via regex allowlists and argument arrays (no shell interpolation).

</details>

## License

[MIT](LICENSE) — PRs for additional agent detectors, hardware bandwidth profiles, and prompt presets are welcome.
