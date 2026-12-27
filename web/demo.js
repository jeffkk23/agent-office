// Interactive Demo Engine for Agent Office (runs zero-backend on GitHub Pages or --demo)
// 4 realistic hardware presets with live workload simulation & instant Memory Guard demonstrations
window.AGENT_OFFICE_DEMO = (() => {
  const clone = o => JSON.parse(JSON.stringify(o));

  const PRESETS = {
    studio512: {
      zh: {
        machine: {
          os: 'macOS', unified: true, cores: 32, ram: 512,
          chip: 'Apple M3 Ultra', cpu: 48.6, gpu: 89,
          used: 304.2, avail: 207.8, wired: 243.0, cached: 128.4,
          gpu_limit: 384, gpu_safe: 355, gpu_name: 'Apple M3 Ultra GPU', pressure: 1,
        },
        staff: [
          { id: 'lms:q38-next', title: '深度推理', safeTitle: '深度推理', detail: 'Qwen3-235B-A22B Q4 · LM Studio', engine: 'lmstudio', model_id: 'qwen3-235b', kind: 'model', state: 'busy', raw: 'generating', queue: 0, slots: 4, gb: 105, context: 65536 },
          { id: 'lms:gemma-31b', title: '长文精读', safeTitle: '长文精读', detail: 'Gemma 4 31B BF16 · LM Studio', engine: 'lmstudio', model_id: 'gemma-4-31b', kind: 'model', state: 'busy', raw: 'processingPrompt', queue: 0, slots: 4, gb: 32, context: 32768 },
          { id: 'lms:fast-35b', title: '快答专员', safeTitle: '快答专员', detail: 'Qwen3-32B Fast · LM Studio', engine: 'lmstudio', model_id: 'qwen3-32b', kind: 'model', state: 'loading', raw: 'queued', queue: 2, slots: 4, gb: 34, context: 32768 },
          { id: 'lms:mini-8b', title: '轻量助手', safeTitle: '轻量助手', detail: 'Llama-3.1-8B · Ollama', engine: 'ollama', model_id: 'llama3.1:8b', kind: 'model', state: 'idle', raw: 'idle', queue: 0, slots: 2, gb: 5.2, context: 16384 },
          { id: 'lms:nomic', title: '向量检索', safeTitle: '向量检索', detail: 'Nomic Embed v1.5 · Ollama', engine: 'ollama', model_id: 'nomic-embed', kind: 'model', state: 'busy', raw: 'embedding', queue: 0, slots: 0, gb: 0.3, context: 8192 },
          { id: 'sys-bot', title: '系统管家', safeTitle: '系统管家', detail: '整机健康与晚报巡检', kind: 'bot', state: 'idle', cpu: 0.6, mb: 140, pid: 2104, age: '6d 11h' },
          { id: 'claude-code', title: 'Claude Code', safeTitle: '代码助手', detail: '多仓库重构与自动化测试', kind: 'task', state: 'busy', cpu: 42.6, mb: 980, pid: 8821, age: '02:14:09' },
          { id: 'codex', title: 'Codex 审稿', safeTitle: '审稿专员', detail: '异构红队代码与文档复核', kind: 'task', state: 'busy', cpu: 36.8, mb: 740, pid: 9012, age: '00:48:21' },
          { id: 'openclaw', title: 'OpenClaw', safeTitle: '决策参谋', detail: '跨群消息监听与自动摘要', kind: 'bot', state: 'busy', cpu: 28.4, mb: 520, pid: 4108, age: '4d 02h' },
          { id: 'macro-bot', title: '宏观研究', safeTitle: '宏观研究', detail: '每日利率/财报抓取与简报', kind: 'bot', state: 'busy', cpu: 19.2, mb: 310, pid: 4920, age: '3d 19h' },
          { id: 'coach-bot', title: '语感教练', safeTitle: '语感教练', detail: '每日晨读语音评估', kind: 'bot', state: 'idle', cpu: 0.2, mb: 165, pid: 5011, age: '5d 04h' },
          { id: 'comfyui', title: 'ComfyUI', safeTitle: '视觉生成', detail: 'Flux.2 批量出图队列（剩 4 张）', kind: 'art', state: 'busy', cpu: 22.0, mb: 4200, pid: 7710, queue: 4, age: '12:08:40' },
          { id: 'eval-runner', title: '批量评测', safeTitle: '批量评测', detail: '夜间 2,000 条剧本自动打分', kind: 'task', state: 'busy', cpu: 64.2, mb: 2140, pid: 9415, age: '01:12:55' },
          { id: 'rag-sync', title: '向量同步', safeTitle: '向量同步', detail: 'Obsidian 知识库增量切片索引', kind: 'task', state: 'busy', cpu: 31.4, mb: 890, pid: 9520, age: '00:18:30' },
        ],
        infra: [['Ollama', true], ['LM Studio', true], ['Webhook API', true], ['Demo 模拟流', true]],
        top: [[9415, 'eval_batch.py', 64.2, '%'], [8821, 'claude-code', 42.6, '%'], [9012, 'codex-cli', 36.8, '%'], [9520, 'rag_sync.py', 31.4, '%']],
        jobs: [{ name: '夜间知识库切片 & 批量评审', path: 'batch_eval', done: 1640, total: 2000, finished: false, running: true, candidate: 1412, manual: 228 }],
      },
      en: {
        machine: {
          os: 'macOS', unified: true, cores: 32, ram: 512,
          chip: 'Apple M3 Ultra', cpu: 48.6, gpu: 89,
          used: 304.2, avail: 207.8, wired: 243.0, cached: 128.4,
          gpu_limit: 384, gpu_safe: 355, gpu_name: 'Apple M3 Ultra GPU', pressure: 1,
        },
        staff: [
          { id: 'lms:q38-next', title: 'Deep Reasoner', safeTitle: 'Deep Reasoner', detail: 'Qwen3-235B-A22B Q4 · LM Studio', engine: 'lmstudio', model_id: 'qwen3-235b', kind: 'model', state: 'busy', raw: 'generating', queue: 0, slots: 4, gb: 105, context: 65536 },
          { id: 'lms:gemma-31b', title: 'Long Reader', safeTitle: 'Long Reader', detail: 'Gemma 4 31B BF16 · LM Studio', engine: 'lmstudio', model_id: 'gemma-4-31b', kind: 'model', state: 'busy', raw: 'processingPrompt', queue: 0, slots: 4, gb: 32, context: 32768 },
          { id: 'lms:fast-35b', title: 'Fast Router', safeTitle: 'Fast Router', detail: 'Qwen3-32B Fast · LM Studio', engine: 'lmstudio', model_id: 'qwen3-32b', kind: 'model', state: 'loading', raw: 'queued', queue: 2, slots: 4, gb: 34, context: 32768 },
          { id: 'lms:mini-8b', title: 'Lite Helper', safeTitle: 'Lite Helper', detail: 'Llama-3.1-8B · Ollama', engine: 'ollama', model_id: 'llama3.1:8b', kind: 'model', state: 'idle', raw: 'idle', queue: 0, slots: 2, gb: 5.2, context: 16384 },
          { id: 'lms:nomic', title: 'Embeddings', safeTitle: 'Embeddings', detail: 'Nomic Embed v1.5 · Ollama', engine: 'ollama', model_id: 'nomic-embed', kind: 'model', state: 'busy', raw: 'embedding', queue: 0, slots: 0, gb: 0.3, context: 8192 },
          { id: 'sys-bot', title: 'Ops Steward', safeTitle: 'Ops Steward', detail: 'Daily health digest & uptime guard', kind: 'bot', state: 'idle', cpu: 0.6, mb: 140, pid: 2104, age: '6d 11h' },
          { id: 'claude-code', title: 'Claude Code', safeTitle: 'Code Agent', detail: 'Multi-repo refactor & automated QA', kind: 'task', state: 'busy', cpu: 42.6, mb: 980, pid: 8821, age: '02:14:09' },
          { id: 'codex', title: 'Codex Audit', safeTitle: 'Review Agent', detail: 'Cross-model red-team code review', kind: 'task', state: 'busy', cpu: 36.8, mb: 740, pid: 9012, age: '00:48:21' },
          { id: 'openclaw', title: 'OpenClaw', safeTitle: 'Inbox Agent', detail: 'Multi-channel monitor & briefs', kind: 'bot', state: 'busy', cpu: 28.4, mb: 520, pid: 4108, age: '4d 02h' },
          { id: 'macro-bot', title: 'Macro Brief', safeTitle: 'Research Bot', detail: 'Rates & earnings morning digest', kind: 'bot', state: 'busy', cpu: 19.2, mb: 310, pid: 4920, age: '3d 19h' },
          { id: 'coach-bot', title: 'Voice Coach', safeTitle: 'Voice Coach', detail: 'Daily pronunciation & drills', kind: 'bot', state: 'idle', cpu: 0.2, mb: 165, pid: 5011, age: '5d 04h' },
          { id: 'comfyui', title: 'ComfyUI', safeTitle: 'Visual Gen', detail: 'Flux.2 batch render queue (4 left)', kind: 'art', state: 'busy', cpu: 22.0, mb: 4200, pid: 7710, queue: 4, age: '12:08:40' },
          { id: 'eval-runner', title: 'Batch Eval', safeTitle: 'Batch Eval', detail: 'Overnight scoring pipeline (2k docs)', kind: 'task', state: 'busy', cpu: 64.2, mb: 2140, pid: 9415, age: '01:12:55' },
          { id: 'rag-sync', title: 'RAG Indexer', safeTitle: 'Vector Sync', detail: 'Obsidian vault incremental embedding', kind: 'task', state: 'busy', cpu: 31.4, mb: 890, pid: 9520, age: '00:18:30' },
        ],
        infra: [['Ollama', true], ['LM Studio', true], ['Webhook API', true], ['Demo Stream', true]],
        top: [[9415, 'eval_batch.py', 64.2, '%'], [8821, 'claude-code', 42.6, '%'], [9012, 'codex-cli', 36.8, '%'], [9520, 'rag_sync.py', 31.4, '%']],
        jobs: [{ name: 'Overnight Knowledge Chunking & Eval', path: 'batch_eval', done: 1640, total: 2000, finished: false, running: true, candidate: 1412, manual: 228 }],
      },
    },

    mac16: {
      zh: {
        machine: {
          os: 'macOS', unified: true, cores: 10, ram: 16,
          chip: 'Apple M4 (16GB)', cpu: 62.4, gpu: 84,
          used: 14.1, avail: 1.9, wired: 9.8, cached: 1.4,
          gpu_limit: 12.0, gpu_safe: 10.8, gpu_name: 'Apple M4 GPU', pressure: 2,
        },
        staff: [
          { id: 'ollama:qwen2.5:14b', title: '主力推理', safeTitle: '主力推理', detail: 'qwen2.5:14b-q4 · Ollama', engine: 'ollama', model_id: 'qwen2.5:14b', kind: 'model', state: 'busy', raw: 'generating', queue: 1, slots: 2, gb: 8.9, context: 16384 },
          { id: 'ollama:llama3.1:8b', title: '闲置大胃王', safeTitle: '备用模型', detail: 'llama3.1:8b (已闲置 28 分钟) · Ollama', engine: 'ollama', model_id: 'llama3.1:8b', kind: 'model', state: 'idle', raw: 'idle', queue: 0, slots: 2, gb: 4.9, context: 8192, staleSec: 1680 },
          { id: 'claude-code', title: 'Claude Code', safeTitle: '代码助手', detail: '前端重构中', kind: 'task', state: 'busy', cpu: 38.5, mb: 740, pid: 4120, age: '00:54:12' },
          { id: 'rag-bot', title: '笔记助手', safeTitle: '笔记助手', detail: '本地知识检索', kind: 'bot', state: 'idle', cpu: 0.4, mb: 210, pid: 4291, age: '03:12:00' },
        ],
        infra: [['Ollama', true], ['LM Studio', false], ['Memory Guard', true]],
        top: [[3102, 'ollama-runner', 142.0, '%'], [4120, 'claude-code', 38.5, '%'], [1204, 'Cursor Helper', 24.1, '%']],
        jobs: [],
      },
      en: {
        machine: {
          os: 'macOS', unified: true, cores: 10, ram: 16,
          chip: 'Apple M4 (16GB)', cpu: 62.4, gpu: 84,
          used: 14.1, avail: 1.9, wired: 9.8, cached: 1.4,
          gpu_limit: 12.0, gpu_safe: 10.8, gpu_name: 'Apple M4 GPU', pressure: 2,
        },
        staff: [
          { id: 'ollama:qwen2.5:14b', title: 'Main LLM', safeTitle: 'Main LLM', detail: 'qwen2.5:14b-q4 · Ollama', engine: 'ollama', model_id: 'qwen2.5:14b', kind: 'model', state: 'busy', raw: 'generating', queue: 1, slots: 2, gb: 8.9, context: 16384 },
          { id: 'ollama:llama3.1:8b', title: 'Idle Hog', safeTitle: 'Spare LLM', detail: 'llama3.1:8b (idle 28m) · Ollama', engine: 'ollama', model_id: 'llama3.1:8b', kind: 'model', state: 'idle', raw: 'idle', queue: 0, slots: 2, gb: 4.9, context: 8192, staleSec: 1680 },
          { id: 'claude-code', title: 'Claude Code', safeTitle: 'Code Agent', detail: 'Refactoring React app', kind: 'task', state: 'busy', cpu: 38.5, mb: 740, pid: 4120, age: '00:54:12' },
          { id: 'rag-bot', title: 'Notes Bot', safeTitle: 'Notes Bot', detail: 'Local markdown search', kind: 'bot', state: 'idle', cpu: 0.4, mb: 210, pid: 4291, age: '03:12:00' },
        ],
        infra: [['Ollama', true], ['LM Studio', false], ['Memory Guard', true]],
        top: [[3102, 'ollama-runner', 142.0, '%'], [4120, 'claude-code', 38.5, '%'], [1204, 'Cursor Helper', 24.1, '%']],
        jobs: [],
      },
    },

    mini64: {
      zh: {
        machine: {
          os: 'macOS', unified: true, cores: 14, ram: 64,
          chip: 'Apple M4 Pro (64GB)', cpu: 24.8, gpu: 38,
          used: 33.4, avail: 30.6, wired: 24.6, cached: 14.2,
          gpu_limit: 48.0, gpu_safe: 43.5, gpu_name: 'Apple M4 Pro GPU', pressure: 1,
        },
        staff: [
          { id: 'ollama:qwen3:32b', title: '主力推理', safeTitle: '主力推理', detail: 'qwen3:32b-q4 · Ollama', engine: 'ollama', model_id: 'qwen3:32b', kind: 'model', state: 'busy', raw: 'generating', queue: 0, slots: 2, gb: 19.8, context: 32768 },
          { id: 'ollama:llama3.1:8b', title: '快答路由', safeTitle: '快答路由', detail: 'llama3.1:8b · Ollama', engine: 'ollama', model_id: 'llama3.1:8b', kind: 'model', state: 'idle', raw: 'idle', queue: 0, slots: 4, gb: 4.9, context: 16384 },
          { id: 'ollama:nomic', title: '向量引擎', safeTitle: '向量引擎', detail: 'nomic-embed-text · Ollama', engine: 'ollama', model_id: 'nomic-embed-text', kind: 'model', state: 'idle', raw: 'idle', queue: 0, slots: 0, gb: 0.3, context: 8192 },
          { id: 'claude-code', title: 'Claude Code', safeTitle: '编码助手', detail: '等待点击允许执行 Bash (pytest)', kind: 'task', state: 'waiting', cpu: 2.4, mb: 820, pid: 3310, age: '01:10:22' },
          { id: 'codex', title: 'Codex CLI', safeTitle: '测试专员', detail: '待命中', kind: 'task', state: 'idle', cpu: 0.3, mb: 210, pid: 3421, age: '02:05:11' },
          { id: 'openclaw', title: 'OpenClaw', safeTitle: '消息管家', detail: '监听 Telegram / 飞书指令', kind: 'bot', state: 'idle', cpu: 0.9, mb: 340, pid: 1890, age: '2d 04h' },
          { id: 'digest-bot', title: '日报抓取', safeTitle: '情报汇总', detail: 'HN & GitHub 趋势定时摘要', kind: 'bot', state: 'busy', cpu: 14.2, mb: 260, pid: 5102, age: '00:04:18' },
        ],
        infra: [['Ollama', true], ['LM Studio', false], ['Webhook API', true]],
        top: [[3310, 'claude-code', 26.4, '%'], [5102, 'digest_bot.py', 14.2, '%'], [1890, 'openclaw', 0.9, '%']],
        jobs: [],
      },
      en: {
        machine: {
          os: 'macOS', unified: true, cores: 14, ram: 64,
          chip: 'Apple M4 Pro (64GB)', cpu: 24.8, gpu: 38,
          used: 33.4, avail: 30.6, wired: 24.6, cached: 14.2,
          gpu_limit: 48.0, gpu_safe: 43.5, gpu_name: 'Apple M4 Pro GPU', pressure: 1,
        },
        staff: [
          { id: 'ollama:qwen3:32b', title: 'Main 32B', safeTitle: 'Main 32B', detail: 'qwen3:32b-q4 · Ollama', engine: 'ollama', model_id: 'qwen3:32b', kind: 'model', state: 'busy', raw: 'generating', queue: 0, slots: 2, gb: 19.8, context: 32768 },
          { id: 'ollama:llama3.1:8b', title: 'Fast 8B', safeTitle: 'Fast 8B', detail: 'llama3.1:8b · Ollama', engine: 'ollama', model_id: 'llama3.1:8b', kind: 'model', state: 'idle', raw: 'idle', queue: 0, slots: 4, gb: 4.9, context: 16384 },
          { id: 'ollama:nomic', title: 'Embeddings', safeTitle: 'Embeddings', detail: 'nomic-embed-text · Ollama', engine: 'ollama', model_id: 'nomic-embed-text', kind: 'model', state: 'idle', raw: 'idle', queue: 0, slots: 0, gb: 0.3, context: 8192 },
          { id: 'claude-code', title: 'Claude Code', safeTitle: 'Code Agent', detail: 'Waiting for permission to run Bash (pytest)', kind: 'task', state: 'waiting', cpu: 2.4, mb: 820, pid: 3310, age: '01:10:22' },
          { id: 'codex', title: 'Codex CLI', safeTitle: 'QA Agent', detail: 'Standing by', kind: 'task', state: 'idle', cpu: 0.3, mb: 210, pid: 3421, age: '02:05:11' },
          { id: 'openclaw', title: 'OpenClaw', safeTitle: 'Chat Steward', detail: 'Watching Telegram / Slack', kind: 'bot', state: 'idle', cpu: 0.9, mb: 340, pid: 1890, age: '2d 04h' },
          { id: 'digest-bot', title: 'HN Digest', safeTitle: 'Briefing Bot', detail: 'Summarizing daily AI launches', kind: 'bot', state: 'busy', cpu: 14.2, mb: 260, pid: 5102, age: '00:04:18' },
        ],
        infra: [['Ollama', true], ['LM Studio', false], ['Webhook API', true]],
        top: [[3310, 'claude-code', 26.4, '%'], [5102, 'digest_bot.py', 14.2, '%'], [1890, 'openclaw', 0.9, '%']],
        jobs: [],
      },
    },

    gpu4090: {
      zh: {
        machine: {
          os: 'Linux', unified: false, cores: 16, ram: 64,
          chip: 'AMD Ryzen 9 7950X · RTX 4090', cpu: 31.2, gpu: 64,
          used: 22.8, avail: 41.2, wired: 14.6, cached: 18.0,
          gpu_limit: 24.0, gpu_safe: 21.6, gpu_name: 'NVIDIA RTX 4090 (24GB)', pressure: 1,
        },
        staff: [
          { id: 'vllm:deepseek-r1-14b', title: '推理引擎', safeTitle: '推理引擎', detail: 'DeepSeek-R1-Distill-14B · vLLM', engine: 'vllm', model_id: 'deepseek-r1-14b', kind: 'model', state: 'busy', raw: 'generating', queue: 0, slots: 4, gb: 10.4, context: 32768 },
          { id: 'ollama:qwen2.5-coder:7b', title: '代码补全', safeTitle: '代码补全', detail: 'qwen2.5-coder:7b · Ollama', engine: 'ollama', model_id: 'qwen2.5-coder:7b', kind: 'model', state: 'idle', raw: 'idle', queue: 0, slots: 2, gb: 4.2, context: 16384 },
          { id: 'comfyui', title: 'ComfyUI', safeTitle: '视觉生成', detail: 'SDXL / Flux 实时渲染', kind: 'art', state: 'busy', cpu: 18.4, mb: 3800, pid: 6102, queue: 2, age: '04:15:02' },
          { id: 'aider', title: 'Aider', safeTitle: '编程搭档', detail: '自动修 Bug 与提 PR', kind: 'task', state: 'busy', cpu: 24.0, mb: 490, pid: 7211, age: '00:32:10' },
          { id: 'n8n', title: 'n8n 工作流', safeTitle: '自动化流水线', detail: 'Webhook 线索同步', kind: 'bot', state: 'idle', cpu: 1.1, mb: 410, pid: 2180, age: '8d 02h' },
        ],
        infra: [['NVIDIA 4090', true], ['vLLM :8000', true], ['Ollama', true], ['Webhook API', true]],
        top: [[7211, 'aider', 24.0, '%'], [6102, 'comfyui', 18.4, '%'], [2180, 'n8n', 1.1, '%']],
        jobs: [],
      },
      en: {
        machine: {
          os: 'Linux', unified: false, cores: 16, ram: 64,
          chip: 'AMD Ryzen 9 7950X · RTX 4090', cpu: 31.2, gpu: 64,
          used: 22.8, avail: 41.2, wired: 14.6, cached: 18.0,
          gpu_limit: 24.0, gpu_safe: 21.6, gpu_name: 'NVIDIA RTX 4090 (24GB)', pressure: 1,
        },
        staff: [
          { id: 'vllm:deepseek-r1-14b', title: 'Reasoner', safeTitle: 'Reasoner', detail: 'DeepSeek-R1-Distill-14B · vLLM', engine: 'vllm', model_id: 'deepseek-r1-14b', kind: 'model', state: 'busy', raw: 'generating', queue: 0, slots: 4, gb: 10.4, context: 32768 },
          { id: 'ollama:qwen2.5-coder:7b', title: 'Code LLM', safeTitle: 'Code LLM', detail: 'qwen2.5-coder:7b · Ollama', engine: 'ollama', model_id: 'qwen2.5-coder:7b', kind: 'model', state: 'idle', raw: 'idle', queue: 0, slots: 2, gb: 4.2, context: 16384 },
          { id: 'comfyui', title: 'ComfyUI', safeTitle: 'Visual Gen', detail: 'Flux.2 render pipeline', kind: 'art', state: 'busy', cpu: 18.4, mb: 3800, pid: 6102, queue: 2, age: '04:15:02' },
          { id: 'aider', title: 'Aider', safeTitle: 'Code Partner', detail: 'Fixing tests & opening PRs', kind: 'task', state: 'busy', cpu: 24.0, mb: 490, pid: 7211, age: '00:32:10' },
          { id: 'n8n', title: 'n8n Flows', safeTitle: 'Workflow Bot', detail: 'Webhook lead enrichment', kind: 'bot', state: 'idle', cpu: 1.1, mb: 410, pid: 2180, age: '8d 02h' },
        ],
        infra: [['NVIDIA 4090', true], ['vLLM :8000', true], ['Ollama', true], ['Webhook API', true]],
        top: [[7211, 'aider', 24.0, '%'], [6102, 'comfyui', 18.4, '%'], [2180, 'n8n', 1.1, '%']],
        jobs: [],
      },
    },
  };

  let currentKey = 'studio512';
  let stateMap = new Map();
  let detailMap = new Map();
  let tickCount = 0;
  let burstGpuOverride = null;

  function setPreset(key) {
    if (PRESETS[key]) {
      currentKey = key;
      stateMap.clear();
      detailMap.clear();
      tickCount = 0;
      burstGpuOverride = null;
    }
  }

  function triggerBurst() {
    const base = PRESETS[currentKey].en;
    base.staff.forEach((o, i) => {
      if (i % 2 === 0 || o.kind === 'model') stateMap.set(o.id, 'busy');
    });
    burstGpuOverride = 96;
  }

  function triggerApproval(lang) {
    const list = PRESETS[currentKey][lang === 'zh' ? 'zh' : 'en'].staff;
    const target = list.find(o => o.id === 'claude-code') || list.find(o => o.kind !== 'model');
    if (!target) return null;
    const cur = stateMap.get(target.id) || target.state;
    if (cur === 'waiting') {
      stateMap.set(target.id, 'busy');
      detailMap.delete(target.id);
      return false;
    }
    stateMap.set(target.id, 'waiting');
    detailMap.set(target.id, {
      zh: '卡在权限弹窗，等你点击允许执行 Bash (pytest)',
      en: 'Waiting for your permission to run Bash (pytest)',
    });
    return true;
  }

  function addTempAgent(title, task) {
    for (const lang of ['zh', 'en']) {
      const list = PRESETS[currentKey][lang].staff;
      const id = 'webhook-live';
      const idx = list.findIndex(x => x.id === id);
      const item = {
        id, title: title || (lang === 'zh' ? '新打卡员工' : 'Webhook Bot'),
        safeTitle: lang === 'zh' ? '外部员工' : 'Webhook Bot',
        detail: task || (lang === 'zh' ? '通过 POST /api/report 实时上线' : 'Checked in via POST /api/report'),
        kind: 'bot', state: 'busy', cpu: 24.5, mb: 320, via: 'Webhook',
      };
      if (idx >= 0) list[idx] = item;
      else list.push(item);
    }
    stateMap.set('webhook-live', 'busy');
  }

  function nextSnapshot(lang) {
    tickCount += 1;
    const raw = clone(PRESETS[currentKey][lang === 'zh' ? 'zh' : 'en']);
    const now = Date.now() / 1000;

    // Gentle live animation: periodically summon or rest 1 worker so the studio feels alive
    if (tickCount > 1 && tickCount % 4 === 0) {
      const candidates = raw.staff.filter(o => o.id !== 'ollama:llama3.1:8b' && (stateMap.get(o.id) || o.state) !== 'waiting');
      const pick = candidates[tickCount % candidates.length];
      if (pick) {
        const cur = stateMap.get(pick.id) || pick.state;
        stateMap.set(pick.id, cur === 'idle' ? 'busy' : 'idle');
      }
    }

    let busyCount = 0;
    raw.staff.forEach(o => {
      if (stateMap.has(o.id)) o.state = stateMap.get(o.id);
      if (detailMap.has(o.id)) o.detail = detailMap.get(o.id)[lang === 'zh' ? 'zh' : 'en'];
      if (o.state === 'busy' || o.state === 'loading' || o.state === 'waiting') busyCount += 1;
      o.last = o.staleSec ? now - o.staleSec : now - 15;
    });

    const jitter = Math.sin(tickCount * 0.9) * 2.4;
    raw.machine.cpu = Math.max(2, Math.min(96, Math.round((raw.machine.cpu + jitter) * 10) / 10));
    if (raw.machine.gpu != null) {
      const baseGpu = burstGpuOverride != null ? burstGpuOverride : raw.machine.gpu;
      raw.machine.gpu = Math.max(0, Math.min(99, Math.round(baseGpu + jitter * 1.4)));
    }
    raw.jobs.forEach(j => {
      if (!j.finished) j.done = Math.min(j.total, j.done + tickCount * 3);
      j.time = now - 8;
    });

    return {
      ...raw,
      modelsOk: true,
      at: now,
      received: now,
      route: 'demo:' + currentKey,
      gateway: { ok: true, total: 14 + (tickCount % 7), errors: 0, last: { time: now - 12, model: raw.staff[0]?.detail || 'Local LLM', ms: 1620 } },
      ssh: { sessions: 0, cpu: 0 },
      _demoPreset: currentKey,
    };
  }

  const HISTORY_CURVES = {
    studio512: {
      cpu: [18, 22, 19, 25, 31, 28, 36, 42, 39, 44, 52, 49, 46, 54, 58, 51, 47, 50, 53, 49, 46, 51, 49, 49],
      ram: [46, 46, 47, 48, 50, 50, 52, 53, 54, 55, 56, 57, 57, 58, 59, 59, 58, 59, 59, 60, 59, 59, 59, 59],
    },
    mac16: {
      cpu: [24, 28, 35, 42, 48, 45, 52, 59, 66, 61, 58, 64, 71, 68, 63, 60, 65, 69, 64, 62, 66, 63, 61, 62],
      ram: [56, 58, 62, 66, 70, 72, 75, 78, 81, 82, 83, 84, 86, 86, 87, 87, 87, 88, 88, 88, 88, 88, 88, 88],
    },
    mini64: {
      cpu: [12, 15, 18, 22, 19, 25, 31, 28, 24, 21, 26, 29, 34, 30, 27, 23, 25, 28, 26, 24, 22, 27, 25, 25],
      ram: [38, 39, 41, 43, 44, 46, 48, 49, 50, 50, 51, 51, 52, 52, 52, 51, 52, 52, 52, 52, 52, 52, 52, 52],
    },
    gpu4090: {
      cpu: [14, 18, 26, 33, 29, 36, 41, 38, 34, 28, 32, 37, 42, 39, 35, 31, 33, 36, 32, 29, 34, 32, 30, 31],
      ram: [26, 27, 29, 31, 32, 33, 34, 34, 35, 34, 35, 35, 36, 36, 35, 35, 35, 36, 36, 35, 36, 36, 36, 36],
    },
  };

  function seedHistory(key) {
    const k = HISTORY_CURVES[key] ? key : currentKey;
    const c = HISTORY_CURVES[k];
    const now = Date.now() / 1000;
    return c.cpu.map((cpu, i) => ({
      at: now - (c.cpu.length - i) * 180,
      cpu,
      ramPct: c.ram[i],
    }));
  }

  return { setPreset, getPreset: () => currentKey, triggerBurst, triggerApproval, addTempAgent, nextSnapshot, seedHistory };
})();
