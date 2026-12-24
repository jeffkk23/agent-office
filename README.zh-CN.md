<div align="center">

<img src="web/favicon.svg" width="56" height="56" alt="Agent Office" />

# Agent Office · AI 办公室

**零依赖、一条命令启动的本地大模型与 AI Agent 实时可视化办公室——内置统一内存防爆管家、显存物理沙盘与 Claude Code 审批举红牌。**

[English](README.md) · [简体中文](README.zh-CN.md)

[![在线体验 Demo](https://img.shields.io/badge/在线体验-免安装直接玩-10b981?style=flat-square)](https://jeffkk23.github.io/agent-office/?lang=zh)
[![零依赖](https://img.shields.io/badge/依赖-仅需_Python_3.9+_标准库-0f2928?style=flat-square)](#30-秒启动)
[![License: MIT](https://img.shields.io/badge/开源协议-MIT-334155?style=flat-square)](LICENSE)

<br />

<a href="https://jeffkk23.github.io/agent-office/?lang=zh">
  <img src="assets/hero-zh.png" alt="Agent Office 中文主界面" width="100%" />
</a>

*零 `pip install`、零 `npm install`、零 Docker、零遥测上报。自动适配 16GB MacBook、64GB Mac Mini、512GB Mac Studio 与 NVIDIA Windows/Linux 主机。*

</div>

---

## 为什么做这个工具

本地同时跑 Ollama / LM Studio、Claude Code / Codex / OpenClaw、ComfyUI 和定时脚本时，日常最烦的三件事：

1. **内存到底还剩多少全靠猜（尤其 16GB–64GB Mac）**：`Pages free` 会把可回收文件缓存算错，再塞一个 14B/32B 模型会不会触发 Swap 卡死心里没底。
2. **后台 Agent 偷偷卡在审批弹窗**：Claude Code 在后台终端等你点“允许执行”，晾了 20 分钟还以为它在干活。
3. **传统监控只给百分比，不给操作处方**：`htop` 不会提醒你“有个 8B 模型闲置了 28 分钟占着 4.9 GiB，跑一句 `ollama stop` 就能腾出显存”。

Agent Office 用纯 Python 标准库，一条命令把这三件事一次解决。

---

## 核心能力（v0.2.1）

- **忙闲分离的开放式办公室**：待命模型与 Agent 在上方茶水间 / 客厅（高负载时趴垫小猫会睁眼看加班）/ 静读隔间放松；开工立刻小跑回工位亮橙灯（作业）、蓝灯（排队/加载）或红灯（等你审批）。
- **Claude Code 白盒 Hook & 审批举红牌（`--install-hooks`）**：使用 `python -I` 隔离模式＋静默异常兜底（关掉办公室后绝不会在 Claude Code 里报错）。实时显示具体动作，卡在权限弹窗时小人原地闪烁红牌＋标签页提示＋提示音；同时支持 Claude Code / Codex 会话只读 `mtime` 感知，等云端流式吐字 CPU < 1% 时也不会误判成摸鱼。
- **本地大模型显存 × KV Cache × tok/s 物理沙盘（VRAM Lab）**：精确建模 GQA、Gemma 4 混合滑窗（50 SWA + 12 Global 层）、DeepSeek-R1 MLA 与 MoE 激活参数，结合芯片真实显存带宽库（M1–M4 Ultra / RTX 3060–5090）实时预测显存占用与吐字速度。
- **真实内存防爆管家 ＋ 7 天 SQLite 历史波形**：对齐 macOS 活动监视器真实内存算法（`Anonymous + Wired + Compressed`）与 `nvidia-smi`，自动按 16GB→512GB 画出动态虚线可扩容空工位，接入本地 `sqlite3` 7 天历史记录并实时绘制 24h CPU/内存双波形，支持经确认安全卸载闲置大胃王模型。
- **可配置 AI COO 管家 ＋ 极客体验**：默认零成本规则引擎＋优先调用本机空闲模型，也可接任意 OpenAI 兼容 API 与自定义提示词；支持 `⌘K` 命令面板、可选 Web Audio 物理建模机械键盘声、中英一键无缝切换、以及浏览器本地渲染的 2x 隐私脱敏分享卡。

---

## 免安装在线体验

👉 **[打开中文在线互动 Demo](https://jeffkk23.github.io/agent-office/?lang=zh)**

内置 4 套真实硬件场景一键切换（512GB Mac Studio / 16GB MacBook Air 防爆预警 / 64GB Mac Mini / RTX 4090 24GB）。

---

## 30 秒启动

仅需 **Python 3.9+**（无需装任何第三方依赖）：

```bash
git clone https://github.com/jeffkk23/agent-office.git
cd agent-office

# macOS / Linux
python3 office.py

# Windows
python office.py
```

常用参数：

```bash
# 安装 / 卸载 Claude Code 白盒 Hook（支持审批举红牌，关服静默零报错）
python3 office.py --install-hooks
python3 office.py --uninstall-hooks

# 零安装 SSH 远程监控 Mac Studio / Linux GPU 服务器
python3 office.py --ssh my-mac-studio

# 本地打开 4 套硬件预设演示模式
python3 office.py --demo
```

---

## 一行 Webhook 接入任意脚本

```bash
curl -X POST http://127.0.0.1:18942/api/report \
  -H "Content-Type: application/json" \
  -d '{"id":"digest-bot","title":"情报汇总","state":"busy","task":"正在抓取今日热点"}'
```

---

## 隐私与安全

- 默认仅监听 `127.0.0.1`，所有 `POST` 接口带 `Host` / `Origin` / `Sec-Fetch-Site` ＋ JSON `Content-Type` CSRF 校验，零云端遥测。
- `auto` 模式绝不偷调云端 API；密钥仅存本地忽略文件 `config.local.json` 并掩码返回前端；环境变量密钥不落盘。
- 本地卸载命令走严格正则白名单与参数数组（无 Shell 注入风险）。

## 开源协议

[MIT](LICENSE)
