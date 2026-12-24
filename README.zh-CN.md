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

## 核心亮点

- **🏢 一眼看懂的忙闲分离开放式工作室**：
  待命员工全部在上方 **茶水间 / 客厅（带趴垫小橘猫）/ 静读隔间** 放松；只要有任务启动（本机每 3 秒只读采样，Webhook 打卡毫秒级响应），立刻小跑冲回工位并亮起橙色/蓝色聚光框。
- **🧯 内存防爆管家（16GB → 512GB 全档位自动换档）**：
  - 严格对齐 macOS 活动监视器的**真实已用内存算法**（`Anonymous + Wired + Compressed`），并在 Windows/Linux 自动读取 `nvidia-smi` 显存。
  - 在画布上直接画出**随剩余显存和 CPU 实时变化的虚线空工位**（16GB 显示可加几个 `3B/7B`，64GB 显示 `14B/32B`，512GB 显示 `30B/70B`）。
  - 内存吃紧时自动亮起红色防爆条，精准揪出**闲置大胃王模型**，给出 `ollama stop` / `lms unload` 卸载命令与当前内存黄金配比方案。
- **🧠 可接任意 API & 自定义提示词的 AI COO 经营管家**：
  - 开箱内置零成本规则引擎，并自动优先调用本机空闲的 **Ollama / LM Studio**；
  - 支持在页面右上角 **⚙️ 配置 API 与提示词**：填写任意 OpenAI 兼容 API（DeepSeek / OpenAI / OpenRouter / 硅基流动 / 本地网关），自由编辑 **System Prompt**，一键切换三套官方人格（**AI 首席运营官** / **Mac 内存防爆医生** / **算力压榨教练**），回答你最关心的四件事：**饱不饱和、还能加多少、现有内存怎么配比最值、下一步干什么最划算**。
- **🔌 自动探测 + 一行 Webhook 打卡上班**：
  - 开箱自动识别 **Ollama、LM Studio、vLLM、llama.cpp、Claude Code、Codex、OpenClaw、Aider、ComfyUI、n8n**；
  - 你自己的任何 Python/Node/Shell 脚本只需加一行 `POST /api/report`，就能实时小跑进工位开工，干完自动回茶水间喝咖啡。
- **📷 一键导出「隐私脱敏」2x 高清分享卡片**：
  - 点顶栏 **「分享卡片」**，纯浏览器本地生成高颜值 2x PNG（支持自动隐藏私密项目/脚本名），直接发朋友圈、即刻、小红书、X。
- **🌐 零安装 SSH 远程双机监控**：
  - 有独立 Mac Studio 或 Linux GPU 服务器的玩家，在笔记本上跑 `python3 office.py --ssh my-mac`，不往远端写任何文件即可实时监工。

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
