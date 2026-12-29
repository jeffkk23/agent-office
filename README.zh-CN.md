<div align="center">

<img src="web/favicon.svg" width="56" height="56" alt="Agent Office" />

# Agent Office · AI 办公室

**给你的本地大模型和 AI 编程助手，搭一间实时可视化小办公室。**

谁在干活、谁卡着等你点审批、谁在偷偷吃内存，扫一眼就全清楚。<br />
纯 Python 3.9+ 标准库。无需 Docker，无需 npm。

[English](README.md) · [简体中文](README.zh-CN.md) · 姊妹项目：[Agent Ledger](https://github.com/jeffkk23/agent-ledger) · [Seat Zero](https://github.com/jeffkk23/seat-zero)

[![在线体验 Demo](https://img.shields.io/badge/免安装在线试玩-v2.0_直接看效果-10b981?style=flat-square)](https://jeffkk23.github.io/agent-office/?lang=zh)
[![CI](https://github.com/jeffkk23/agent-office/actions/workflows/ci.yml/badge.svg)](https://github.com/jeffkk23/agent-office/actions/workflows/ci.yml)
[![版本](https://img.shields.io/badge/版本-v2.0.0-ea580c?style=flat-square)](#你能直接用到什么)
[![零依赖](https://img.shields.io/badge/零依赖-仅需_Python_3.9+_标准库-0f2928?style=flat-square)](#快速上手)
[![License: MIT](https://img.shields.io/badge/开源协议-MIT-334155?style=flat-square)](LICENSE)

<br />

<a href="https://jeffkk23.github.io/agent-office/?lang=zh">
  <img src="assets/demo-en.gif" alt="Agent Office 实时动态演示：Claude Code 等审批时举红牌，待命模型在茶水间歇着" width="100%" />
</a>

*Claude Code 卡在权限弹窗时会原地举红牌叫你；没活干的模型就去茶水间歇着。*

</div>

---

## 为什么做这个工具

同时跑着 Ollama、LM Studio、Claude Code、Codex 和一堆后台脚本时，电脑里的终端标签页很快就会乱成一团。

有天下午我去倒了杯咖啡，20 分钟后回来发现 Claude Code 在某个后台标签页里一直卡在权限确认上干等我点「允许」。另一次我在 Mac 上多拉了一个模型，整机突然变卡，查了半天才发现后台有个闲置的 8B 模型悄悄占着 5 GB 内存没放。

我就想要一个扫一眼就能看清全局的界面：谁在真干活、谁卡住等你审批、电脑到底还剩多少可用内存。

---

## 快速上手

### 1. 打开浏览器直接玩（免安装）

👉 **[打开中文在线互动 Demo →](https://jeffkk23.github.io/agent-office/?lang=zh)**

一键切换 4 套模拟硬件场景：
- **512GB Mac Studio** — 多模型高并发工作室全开
- **16GB MacBook Air** — 内存告急时揪出闲置 `llama3.1:8b`
- **64GB Mac mini** — 32B 本地模型 + 编程 Agent 平衡配置
- **NVIDIA RTX 4090 (24GB)** — 独立显存账本 + vLLM + ComfyUI

### 2. 在本机 10 秒跑起来

仅需 **Python 3.9+**，无需虚拟环境、无需安装任何第三方依赖：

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
# 接入 Claude Code 静默 Hook（实时动作 + 卡审批举红牌，关掉办公室零报错）
python3 office.py --install-hooks
python3 office.py --uninstall-hooks

# 零安装 SSH 远程查看你的 Mac Studio 或 Linux GPU 主机
python3 office.py --ssh my-mac-studio

# 本地打开 4 套硬件预设演示模式
python3 office.py --demo

# 指定端口
python3 office.py --port 8080
```

---

## 你能直接用到什么

- **忙闲分明的开放式办公室**：待命的模型和 Agent 在上方茶水间、沙发区（高负载时趴垫小橘猫会睁眼看大家加班）和静读区歇着；任务一来走回工位，亮**橙灯**（干活中）、**蓝灯**（排队/加载）或**红灯**（等你审批）。
- **v2.0 全新升级 · GPU 满载战时支援模式（GPU ≥ 75% 自动激活）**：哪怕只有 1–2 个重型任务把 GPU 打满到 95%–100%，办公室也不会看起来空荡荡——空闲地板自动变为**「GPU 降温补给站」**（旋转小风扇＋冰美式＋热力条）和**「4 人算力支援席」**（喂数据 / 并发推理 / 结果落盘 / 给 GPU 降温），走廊里还有 2 位戴橙色帽子的后勤小人来回端咖啡、搬数据，配多股带流动光球的橙色高压光缆。**绝不伪造待命员工加班**，GPU 一降载瞬间撤场还原清爽空位。
- **再也不会漏掉 Claude Code 审批弹窗（`--install-hooks`）**：实时显示正在执行的操作（如 `Edit auth.ts`、`Bash pytest`），卡在权限弹窗时闪烁红牌＋标签页提醒＋可选提示音。同时读取只读会话活跃度，等云端流式回复 CPU 低于 1% 时也不会误判成摸鱼。
- **真实内存守护 ＋ 动态空工位**：从 16GB 笔记本到 512GB 工作站自动核算可用内存/显存，估算还能再塞几个模型或 Agent，揪出长时间吃灰的大胃王模型并支持确认后一键卸载。
- **显存与速度估算沙盘**：内置 10 个主流开源模型预设（`Qwen3`、`DeepSeek-R1`、`Gemma 4`、`Llama 3.1 / 3.3`），下载前先按量化精度与上下文长度估算显存占用和吐字速度。
- **自带资源体检顾问（AI COO）**：离线开箱即用、零 API 费用（规则引擎＋可选调用本机空闲模型），也可接入任意 OpenAI 兼容 API 与自定义提示词，结合本地 7 天历史记录排查瓶颈。
- **顺手的小细节**：`⌘K` / `Ctrl+K` 快捷命令面板、随忙碌人数自动变速的合成机械键盘环境音、中英一键切换、以及 2x 隐私脱敏 PNG 分享卡。

<p align="center">
  <img src="assets/hero-zh.png" alt="Agent Office 中文主界面（512GB Mac Studio 预设）" width="100%" />
</p>

<p align="center">
  <img src="assets/demo-tight-ram.png" alt="16GB MacBook Air 内存守护告警" width="96%" />
</p>

---

## 一行代码接入你自己的脚本或机器人

```bash
# 上工位干活
curl -X POST http://127.0.0.1:18942/api/report \
  -H "Content-Type: application/json" \
  -d '{"id":"digest-bot","title":"情报汇总","state":"busy","task":"正在抓取今日热点"}'

# 干完回茶水间
curl -X POST http://127.0.0.1:18942/api/report \
  -H "Content-Type: application/json" \
  -d '{"id":"digest-bot","title":"情报汇总","state":"idle"}'
```

常驻后台脚本可复制 `examples/agents.example.json` 为 `agents.json`（已被 git 忽略）进行持久登记。

---

## 给极客的底层细节

约 5,700 行零依赖 Python + 原生 JS，无任何数据上报或埋点。

<details>
<summary><strong>点击展开：真实内存算法、显存估算公式、7 天 SQLite 历史与安全边界</strong></summary>

- **macOS 与显卡内存核算**：macOS 端按与活动监视器一致的 `Anonymous + Wired + Compressed` 口径统计（避免被 `vm_stat Pages free` 的可回收缓存误导），NVIDIA 端直读 `nvidia-smi`，覆盖 16GB 到 512GB 分档保护。
- **架构级显存与速度估算（`agent_office/physics.py`）**：支持 GQA、Gemma 4 混合滑窗注意力（50 层 SWA + 12 层 Global）、DeepSeek-R1 MLA（`kv_lora_rank + qk_rope_head_dim`）、MoE 激活参数、KV 量化（`FP16 / Q8_0 / Q4_0`）与主流芯片显存带宽参考库（`M1–M4 Ultra`、`RTX 3060–5090`、`A100/H100`）。
- **7 天本地 SQLite 历史记录（`agent_office/history.py`）**：将本机 CPU、内存与模型使用轨迹记录在本地 `office_history.db`，驱动前端 24h 实时波形与闲置审计。
- **隔离且不阻塞的 Hook（`agent_office/hooks.py`）**：Claude Code Hook 以 `python -I` 隔离运行，跨 Windows/macOS/Linux 完整保留 UTF-8 中文载荷，关闭 Agent Office 后静默返回退出码 `0`，绝不刷终端报错。
- **纯本机安全模型**：默认仅绑定 `127.0.0.1`，所有 `POST` 接口校验 `Host` / `Origin` / `Sec-Fetch-Site` ＋ JSON `Content-Type` 防 CSRF；`auto` 模式绝不偷调付费云端 API；用户手动配置的 API Key 仅存于本地忽略文件 `config.local.json`（本地明文存储、前端掩码展示；环境变量中的 Key 绝不落盘）；本地 `ollama stop` / `lms unload` 走正则白名单与参数数组，无 Shell 注入风险。

</details>

## 开源协议

[MIT](LICENSE) — 欢迎提 PR 补充更多 Agent 探测器、硬件带宽配置与提示词模板。
