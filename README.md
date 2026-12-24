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

## Key Features (v0.2)

- **🏢 Instant Busy/Idle Visual Floorplan (with Crafted Details):** Idle models and agents relax in the top **Cafe / Lounge / Quiet Study** (watch the sleeping studio cat wake up when ≥5 workers go into crunch mode!). When a task runs (3s local sampling, sub-second via Hooks/Webhook), workers sprint to their desks and light up orange or blue.
- **🚨 Claude Code White-Box Hooks & Red Approval Flags (`--install-hooks`):**
  - Run `python3 office.py --install-hooks` to safely attach non-blocking read-only hooks to Claude Code.
  - See exact live tool actions (`Edit auth.ts`, `Bash pytest`) and get a **flashing red "NEEDS YOU" flag + browser tab badge + optional chime** the instant an agent blocks waiting for your permission.
- **🧮 Local LLM Inference Physics Lab (VRAM × KV Cache × tok/s):**
  - Click **VRAM Lab** to simulate adding any open-weights model (`Qwen3`, `DeepSeek-R1`, `Gemma 4`, `Llama 3.3`, including **GQA/MLA & MoE** active params) with custom quantization (`Q4_K_M`, `MLX-4bit`, `Q8_0`, `BF16`), context window (`4K → 128K`), parallel slots, and KV precision (`FP16 / Q8_0 / Q4_0`) — predicting exact VRAM footprint and decode `tok/s` from your chip's real memory bandwidth.
- **🧯 Real Memory Guard + 7-Day SQLite Blackbox:**
  - Mirrors macOS Activity Monitor (`Anonymous + Wired + Compressed`) + NVIDIA `nvidia-smi`, draws **live dashed Open Desks** (auto-scaled from 16GB to 512GB), records a **7-day zero-dependency SQLite history** with live load sparklines, flags long-idle memory hogs, and offers confirmation-gated one-click `ollama stop` / `lms unload`.
- **🧠 History-Aware AI COO (Local LLM or Any OpenAI-Compatible API + Custom Prompts):**
  - Feeds your 24h–7d history into either your **free local Ollama / LM Studio model** or **any OpenAI-compatible API** with customizable System Prompts and 3 personas (**AI COO**, **Memory Guard Doctor**, **Throughput Maximizer**).
- **⌨️ Developer Craft (`⌘K` Command Palette + Physical Mechanical Keyboard Audio + Share Card):**
  - Hit `Ctrl+K` / `⌘K` to jump to any worker or tool; toggle **optional Web Audio tactile mechanical keystrokes** whose typing cadence scales with live busy workers; click **Share Card** for a 2x Retina privacy-safe PNG.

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
