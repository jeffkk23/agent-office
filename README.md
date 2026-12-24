<div align="center">

<img src="web/favicon.svg" width="72" height="72" alt="Agent Office Logo" />

# Agent Office

**Turn your local LLMs, coding agents & scripts into a live visual AI office — with a real-time Memory Guard and a configurable AI COO.**

[English](README.md) · [简体中文](README.zh-CN.md)

[![Live Demo](https://img.shields.io/badge/Live_Demo-Try_Now_in_Browser-10b981?style=for-the-badge)](https://jeffkk23.github.io/agent-office/)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-Zero_(Python_Stdlib)-0f2928?style=for-the-badge)](#quick-start-30-seconds)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)](LICENSE)

<br />

<a href="https://jeffkk23.github.io/agent-office/">
  <img src="assets/hero-en.png" alt="Agent Office Live Studio" width="100%" />
</a>

*Works on **16GB MacBooks**, **64GB Mac Minis**, **512GB Mac Studios**, and **NVIDIA Windows / Linux rigs** — zero build step, zero telemetry.*

</div>

---

## Why Agent Office?

Running local AI in 2026 means juggling **Ollama / LM Studio**, **Claude Code / Codex / OpenClaw**, **ComfyUI**, and background scripts — all hidden inside terminal windows.

Every local AI user hits the same 3 walls:
1. **The Memory Guessing Game (especially on 16GB–64GB Macs):** macOS `Pages free` hides reclaimable file cache and misleads you. How many more `7B / 14B / 32B / 70B` models or agents can you safely load before triggering swap thrashing?
2. **Invisible Digital Coworkers:** You have 5–15 local models and background agents running, but you can't tell at a glance who is working, who is queued, and who is sitting idle burning RAM.
3. **Dumb Dashboards Give Numbers, Not Advice:** `htop` and Grafana throw charts at you, never telling you *"your machine is 88% full — run `ollama stop llama3.2:8b` to reclaim 4.9 GiB right now"*.

**Agent Office solves all three in one zero-dependency command.**

---

## Key Features

- **🏢 Instant Busy/Idle Visual Floorplan (0.2s At-a-Glance Clarity):** Idle models and agents relax in the top **Cafe / Lounge (with a sleeping cat) / Quiet Study**. When a task runs (3s local sampling, sub-second for Webhook check-ins), they sprint to their desk and light up orange or blue.
- **🧯 Real Memory Guard (16GB → 512GB Auto-Scaling):**
  - Mirrors macOS Activity Monitor (`Anonymous + Wired + Compressed`) instead of fake free-page numbers, plus `nvidia-smi` VRAM tracking on Windows/Linux.
  - Draws **live dashed Open Desks** right on the floorplan showing exact headroom for your tier (`3B/7B` on 16GB, `7B/14B` on 24–32GB, `14B/32B` on 64GB, `30B/70B` on 128–512GB).
  - Detects **idle memory-hogging models** and gives one-copy `ollama stop` / `lms unload` commands when RAM gets tight.
- **🧠 Configurable AI COO (Local Model or Any OpenAI-Compatible API + Custom Prompts):**
  - Works out of the box with a zero-cost deterministic engine, auto-upgrades to your **idle local Ollama / LM Studio model**, or plugs into **any OpenAI-compatible API** (OpenAI, DeepSeek, OpenRouter, vLLM, etc.).
  - Edit the **System Prompt** right in the UI or switch between 3 built-in personas: **AI Chief Operating Officer**, **Memory Guard & OOM Doctor**, and **Throughput Maximizer**.
- **🔌 Auto-Discovery + 1-Line Webhook Check-In:**
  - Automatically detects **Ollama**, **LM Studio**, **vLLM / llama.cpp**, **Claude Code**, **Codex CLI**, **OpenClaw**, **Aider**, **ComfyUI**, and **n8n**.
  - Any custom Python/Node/bash script can walk into the office with a single `POST /api/report` call.
- **📷 Built-in Privacy-Safe Share Card:** Click **Share Card** to export a crisp 2x Retina PNG with optional automatic name anonymization — ready for X, WeChat, or Reddit.
- **🌐 Remote SSH Probe (Zero Install on Server):** Monitor a headless Mac Studio or Linux GPU box from your laptop with `--ssh your-host` without installing anything on the remote machine.

---

## Live Interactive Demo (Zero Install)

👉 **[Launch Agent Office Live Demo](https://jeffkk23.github.io/agent-office/)**

Switch instantly between 4 real hardware tiers right in your browser:
- 🚀 **512GB Mac Studio** — One-person AI studio at peak workload
- ⚠️ **16GB MacBook Air** — Watch **Memory Guard** catch an idle 8B hog & prescribe a fix
- 💻 **64GB Mac Mini** — Balanced Ollama 32B + Claude Code + Codex setup
- 🎮 **NVIDIA RTX 4090 (24GB)** — Dedicated VRAM ledger + vLLM + ComfyUI

<p align="center">
  <img src="assets/demo-tight-ram.png" alt="16GB MacBook Memory Guard Demo" width="96%" />
</p>

---

## Quick Start (30 Seconds)

Requires only **Python 3.9+** (zero `pip install`, zero `npm install`, zero Docker).

```bash
git clone https://github.com/jeffkk23/agent-office.git
cd agent-office

# macOS / Linux
python3 office.py

# Windows (PowerShell / CMD)
python office.py
```

Other handy modes:

```bash
# Monitor a remote Mac Studio or Linux GPU server over SSH (zero remote install)
python3 office.py --ssh my-mac-studio

# Launch the interactive 4-preset demo locally
python3 office.py --demo

# Custom port
python3 office.py --port 8080
```

---

## Connect Any Custom Agent in 1 Line

Make any script, cron job, or agent walk to a desk and light up when it starts working:

```bash
# macOS / Linux (Bash)
curl -X POST http://127.0.0.1:18942/api/report \
  -H "Content-Type: application/json" \
  -d '{"id":"research-bot","title":"Research Bot","state":"busy","task":"Analyzing 20 papers"}'

# Done — walk back to the cafe lounge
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

Or register persistent local daemons by copying `examples/agents.example.json` to `agents.json` (git-ignored).

---

## How It Compares

| Feature | `htop` / Activity Monitor | Pixel-Art Agent UIs | Static LLM RAM Calculators | **Agent Office** |
|---|:---:|:---:|:---:|:---:|
| Zero-dependency 1-command start | ✅ | ❌ (Heavy stack) | ✅ | **✅ (Python stdlib)** |
| Live Ollama / LM Studio / Coding Agents | ❌ | Partial | ❌ | **✅ Auto-discovered** |
| True macOS Unified Memory & VRAM Guard | Partial | ❌ | Static only | **✅ Real-time + Open Desks** |
| Actionable AI COO (Custom API & Prompt) | ❌ | ❌ | ❌ | **✅ Local + Any API** |
| 1-click Privacy-Safe Share Card | ❌ | ❌ | ❌ | **✅ 2x Retina PNG** |

---

## Privacy & Security

- **100% Local & Read-Only:** Binds to `127.0.0.1` by default, never phones home, never executes destructive commands automatically.
- **API Keys Stay Local:** When running locally via `office.py`, keys are saved only in git-ignored `config.local.json` and masked before ever returning to the browser UI. (In the static GitHub Pages Demo, if you optionally enter an API key to test AI COO, your browser calls your chosen API endpoint directly — Agent Office has no backend server.)
- **Zero Remote Footprint:** `--ssh` mode streams a read-only Python probe over stdin — nothing is written or installed on your remote host.

## License

[MIT](LICENSE) — PRs for new agent detectors, hardware probes, and prompt templates are very welcome!
