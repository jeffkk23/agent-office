<div align="center">

<img src="web/favicon.svg" width="72" height="72" alt="Agent Office Logo" />

# Agent Office · AI 办公室

**把你电脑里的本地大模型、Claude Code、Codex、OpenClaw 和自动化脚本，变成一间一眼看懂的实时数字办公室——内置「内存防爆管家」与「可接任意 API / 自定义提示词的 AI COO」。**

[English](README.md) · [简体中文](README.zh-CN.md)

[![在线体验 Demo](https://img.shields.io/badge/在线体验_Live_Demo-免安装直接玩-10b981?style=for-the-badge)](https://jeffkk23.github.io/agent-office/?lang=zh)
[![零依赖](https://img.shields.io/badge/运行依赖-零第三方包_(纯Python标准库)-0f2928?style=for-the-badge)](#30-秒极速启动)
[![License: MIT](https://img.shields.io/badge/开源协议-MIT-blue?style=for-the-badge)](LICENSE)

<br />

<a href="https://jeffkk23.github.io/agent-office/?lang=zh">
  <img src="assets/hero-zh.png" alt="Agent Office 中文主界面" width="100%" />
</a>

*不需要顶配 Mac Studio！从 **16GB MacBook**、**64GB Mac Mini**、**512GB Mac Studio** 到 **RTX 4090 Windows/Linux 工作站**，一条命令全自动适配。*

</div>

---

## 为什么做 Agent Office？

2026 年，越来越多开发者和超级个体在电脑里同时跑着 **Ollama / LM Studio**、**Claude Code / Codex / OpenClaw**、**ComfyUI** 和各种定时脚本，但大家每天都在被三个真实痛点折磨：

1. **内存老是算不清，动不动就卡死 / 爆内存（尤其 16GB–64GB Mac）：**
   macOS 默认把可回收文件缓存算进已占用，让你根本算不清「到底还剩多少真显存？还能再塞几个 7B / 14B / 32B 模型？再开两个 Agent 会不会爆？」
2. **十几个 AI 员工全躲在黑框终端里，谁在干活谁在摸鱼全靠猜：**
   到底是模型卡住了、队列堵死了，还是机器人早就离线了？每次都要挨个切终端看日志。
3. **传统监控只扔冷冰冰的百分比，不给你管理建议：**
   `htop` 不会告诉你：「你现在 88% 满载，有个 8B 模型闲置了 28 分钟，快跑 `ollama stop llama3.2:8b` 腾出 4.9G 显存！」

**Agent Office 用零依赖、一条命令，把这三个痛点一次打穿。**

---

## 核心亮点（v0.2 深度内核版）

- **🏢 一眼看懂的忙闲分离开放式工作室（带细节彩蛋）**：
  待命员工全在上方 **茶水间 / 客厅 / 静读隔间** 放松（当忙碌人数 ≥ 5 时，趴垫睡觉的小橘猫会警觉睁眼看大家加班！）；有活干时立刻小跑冲回工位亮起橙/蓝聚光框。
- **🚨 Claude Code 白盒 Hook ＋「等你审批举红牌」（`--install-hooks`）**：
  - 一条命令 `python3 office.py --install-hooks` 安全挂载只读非侵入 Hook；
  - 工位实时展示具体动作（如 `Edit auth.ts`、`Bash pytest`）；一旦 Claude 卡在弹窗等你点「允许执行」，**小人立刻原地高举闪烁红牌「等你审批」＋ 浏览器标签页闪烁 ＋ 可选提示音**！
- **🧮 本地大模型显存 × KV Cache × 吐字速度物理沙盘（VRAM Lab）**：
  - 按真实 Transformer 架构（GQA/MLA 注意力头、MoE 激活参数量）＋ 芯片显存带宽库（M1–M4 Ultra / RTX 3090–5090），拖动滑块实时测算任意模型在不同量化（`Q4_K_M / MLX-4bit / Q8_0 / BF16`）、上下文（`4K→128K`）、并发槽位下的精确显存与预估 `tok/s`。
- **🧯 内存防爆管家 ＋ 零依赖 SQLite 7 天历史黑匣子**：
  - 严格对齐 macOS 活动监视器真实内存算法 ＋ NVIDIA `nvidia-smi`，自动画出 16GB→512GB 动态虚线空工位；
  - 后台用 Python 自带 `sqlite3` 静默留存 7 天历史波形与模型真实调用率，揪出“占着显存不干活的僵尸模型”，支持经二次确认**一键安全卸载释放显存**。
- **🧠 带历史记忆的可配置 AI COO 经营管家**：
  - 自动把 24h–7 天历史峰值与僵尸模型账本喂给本机空闲 Ollama/LM Studio 或任意 OpenAI 兼容 API（可自由改写 System Prompt 与切三套人格）。
- **⌨️ 极客体验巧思（`⌘K` 命令面板 ＋ 动态机械键盘声效 ＋ 2x 脱敏分享卡）**：
  - 按 `Ctrl+K` / `⌘K` 秒搜员工与工具；可选开启 **Web Audio 物理建模机械键盘声**（敲击密度随实时忙碌人数动态伸缩）；一键导出 2x 高清隐私脱敏分享卡。

---

## 免安装在线体验（Live Demo）

👉 **[点击直接体验 Agent Office 在线中文版](https://jeffkk23.github.io/agent-office/?lang=zh)**

打开网页即可一键切换 4 套真实硬件预设，还能点 **「⚡ 模拟任务高峰」** 看员工冲回工位：
- 🚀 **512GB Mac Studio** — 一人 AI 公司满载运转态
- ⚠️ **16GB MacBook Air** — 演示内存爆红预警与防 OOM 瘦身处方
- 💻 **64GB Mac Mini** — 独立开发者最常见黄金配置
- 🎮 **RTX 4090 (24GB)** — NVIDIA 独立显存账本与多线程 Agent

---

## 30 秒极速启动

只需 **Python 3.9+**（零 `pip install`、零 `npm install`、零 Docker、零数据库）：

```bash
git clone https://github.com/jeffkk23/agent-office.git
cd agent-office

# macOS / Linux
python3 office.py

# Windows (PowerShell / CMD)
python office.py
```

其他常用启动方式：

```bash
# 零安装 SSH 远程监控你的 Mac Studio 或 GPU 服务器
python3 office.py --ssh my-mac-studio

# 本地启动 4 套硬件预设的互动演示模式
python3 office.py --demo
```

---

## 一行代码把你自己的脚本/机器人接入办公室

```bash
# macOS / Linux：上班打卡，小人立刻从茶水间冲回工位亮灯
curl -X POST http://127.0.0.1:18942/api/report \
  -H "Content-Type: application/json" \
  -d '{"id":"digest-bot","title":"情报汇总","state":"busy","task":"正在抓取今日热点"}'

# 下班摸鱼：干完活自动溜达回休息区
curl -X POST http://127.0.0.1:18942/api/report \
  -H "Content-Type: application/json" \
  -d '{"id":"digest-bot","title":"情报汇总","state":"idle"}'
```

Windows PowerShell：
```powershell
Invoke-RestMethod -Method Post -Uri http://127.0.0.1:18942/api/report `
  -ContentType "application/json" `
  -Body '{"id":"digest-bot","title":"情报汇总","state":"busy","task":"正在抓取今日热点"}'
```

也可以把 `examples/agents.example.json` 复制为根目录的 `agents.json`（已被 `.gitignore` 忽略），永久绑定你的本地常驻脚本。

---

## 安全与隐私承诺

- **100% 本地只读**：默认仅监听 `127.0.0.1`，绝不上报任何遥测数据，绝不自动执行删/停进程等破坏操作。
- **API Key 严守本机**：本地运行 `office.py` 时，密钥仅存于本地 `config.local.json`（`.gitignore` 强隔离）且返回前端前自动掩码。（静态在线 Demo 中若你主动填写 API Key 测试大模型复盘，则由浏览器直连你指定的接口，本项目无任何中转后端。）
- **MIT 开源协议**：欢迎 Star、Fork、提交新 Agent 识别器与 AI COO 提示词模板！
