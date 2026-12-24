<div align="center">

<img src="web/favicon.svg" width="56" height="56" alt="Agent Office" />

# Agent Office

**A zero-dependency visual floorplan, memory guard, and inference physics lab for your local LLMs and coding agents.**

[English](README.md) · [简体中文](README.zh-CN.md)

[![Live Demo](https://img.shields.io/badge/Live_Demo-jeffkk23.github.io-10b981?style=flat-square)](https://jeffkk23.github.io/agent-office/)
[![Python 3.9+ Stdlib](https://img.shields.io/badge/Dependencies-Python_3.9+_Stdlib_Only-0f2928?style=flat-square)](#quick-start)
[![License: MIT](https://img.shields.io/badge/License-MIT-334155?style=flat-square)](LICENSE)

<br />

<a href="https://jeffkk23.github.io/agent-office/">
  <img src="assets/demo-en.gif" alt="Agent Office live demo animation" width="100%" />
</a>

*Zero `pip install`, zero `npm install`, zero Docker, zero telemetry. Runs on 16GB MacBooks, 64GB Mac Minis, 512GB Mac Studios, and NVIDIA Windows/Linux boxes.*

</div>

---

## Why I built this

Running local AI today usually means juggling Ollama or LM Studio alongside Claude Code, Codex, ComfyUI, and background scripts across ten terminal tabs. Three annoyances kept biting me every day:

1. **Unified Memory guesswork on macOS.** `vm_stat` `Pages free` counts reclaimable file cache poorly, so it is hard to tell how much real VRAM headroom is left before a 14B/32B model triggers swap thrashing.
2. **Silent agent stalls.** Coding agents sit blocked on a permission prompt in a background terminal tab for twenty minutes while you assume they are still working.
3. **Charts without prescriptions.** `htop` shows percentages, not *"you have an idle 8B model holding 4.9 GiB — run `ollama stop llama3.2:8b` to clear room."*

Agent Office fixes all three in a single `python3 office.py` command.

---

## What it does

- **Busy / idle studio floorplan.** Idle models and agents hang out in the top lounge (cafe, living area with a studio cat that wakes up at high load, and quiet study). When a task starts, workers walk to their desks and light up orange (active), blue (loading/queued), or red (blocked on approval).
- **Claude Code white-box hooks (`--install-hooks`).** Attaches isolated (`python -I`), silent, non-blocking hooks to `~/.claude/settings.json`. Shows live tool actions (`Edit auth.ts`, `Bash pytest`), raises a flashing red **APPROVE** flag with browser tab notification and chime when Claude blocks on permission, and exits silently (`0`) if Agent Office is closed. Also checks read-only session `mtime` for Claude Code and Codex so agents waiting on streaming API responses stay visibly active even at <1% CPU.
- **VRAM, KV-Cache & tok/s Physics Lab.** Simulates loading open-weights models (`Qwen3`, `DeepSeek-R1`, `Gemma 4`, `Llama 3.3`) across quantizations (`Q4_K_M`, `MLX-4bit`, `Q6_K`, `Q8_0`, `BF16`), context sizes (`4K–128K`), parallel slots, and KV precision (`FP16 / Q8_0 / Q4_0`). Models GQA, Gemma 4 hybrid sliding-window attention (50 SWA + 12 global layers), DeepSeek MLA (`kv_lora_rank + qk_rope_head_dim`), MoE active parameters, and chip memory bandwidth (`M1–M4 Ultra`, `RTX 3060–5090`, `A100/H100`).
- **Real Memory Guard & 7-day SQLite history.** Mirrors macOS Activity Monitor (`Anonymous + Wired + Compressed`) and NVIDIA `nvidia-smi`, scales live dashed **Open Desks** from 16GB to 512GB, records 7 days of CPU/RAM/model usage in local `sqlite3` (rendered live in the 24h sparkline), flags long-idle memory hogs, and supports confirmation-gated local `ollama stop` / `lms unload`.
- **Optional AI COO advisor.** Works out-of-the-box with a deterministic zero-API rules engine, automatically prefers an idle local Ollama/LM Studio model when available, or connects to any OpenAI-compatible API with customizable System Prompts and 3 built-in personas.
- **Small touches.** `⌘K` / `Ctrl+K` command palette, optional Web Audio synthesized mechanical keyboard ambience (cadence scales with active workers), one-click EN/ZH language toggle, and a browser-rendered 2x Retina privacy-safe PNG share card.

<p align="center">
  <img src="assets/hero-en.png" alt="Agent Office full dashboard (512GB Mac Studio preset)" width="100%" />
</p>

---

## Try it in your browser (no install)

**[Launch Interactive Live Demo](https://jeffkk23.github.io/agent-office/)**

Switch across 4 hardware presets directly in the browser:
- **512GB Mac Studio** — High-concurrency studio workload
- **16GB MacBook Air** — Memory Guard catching an idle 8B hog at 88% RAM
- **64GB Mac Mini** — Balanced 32B local LLM + coding agents
- **NVIDIA RTX 4090 (24GB)** — Dedicated VRAM ledger + vLLM + ComfyUI

<p align="center">
  <img src="assets/demo-tight-ram.png" alt="16GB MacBook Memory Guard alert" width="96%" />
</p>

---

## Quick Start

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
# Attach read-only, non-blocking Claude Code hooks (approval flags & live actions)
python3 office.py --install-hooks
python3 office.py --uninstall-hooks

# Monitor a remote Mac Studio or Linux GPU host over SSH (streams probe via stdin; installs nothing remotely)
python3 office.py --ssh my-mac-studio

# Run the 4-preset interactive demo locally
python3 office.py --demo

# Bind a custom port
python3 office.py --port 8080
```

---

## Report any custom script or agent in 1 line

```bash
# Walk to a desk and start working
curl -X POST http://127.0.0.1:18942/api/report \
  -H "Content-Type: application/json" \
  -d '{"id":"research-bot","title":"Research Bot","state":"busy","task":"Analyzing 20 papers"}'

# Return to the lounge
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

## Privacy & Security

- **Localhost only by default:** Binds `127.0.0.1`, checks `Host` / `Origin` / `Sec-Fetch-Site` + JSON `Content-Type` CSRF guards on all `POST` endpoints, and never sends telemetry.
- **No accidental cloud calls:** `auto` advisor mode only uses local Ollama/LM Studio or built-in rules — external APIs are called only when you explicitly switch provider to `OpenAI-Compatible API`. API keys are stored in git-ignored `config.local.json`, masked before returning to the UI, and environment-variable keys are never written to disk.
- **Isolated hooks & safe unloads:** Claude Code hooks run under `python -I` (ignoring workspace shadowing) and silently exit `0` when the server is stopped. Local unload commands use strict regex allowlists and argument arrays (no shell interpolation).

## License

[MIT](LICENSE) — PRs for additional agent detectors, hardware bandwidth profiles, and prompt presets are welcome.
