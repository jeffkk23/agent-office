// Agent Office UI Controller — Bilingual (EN / ZH) + Live/Demo Dual Mode
// + Memory Guard OOM Advisor + Configurable AI COO (API & Prompt) + 2x Share Card Exporter

const $=s=>document.querySelector(s)
const esc=s=>String(s??'—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const fmt=n=>n==null?'—':Number(n).toLocaleString('en-US')
const stat=(k,v)=>'<div class="row"><span>'+esc(k)+'</span><b>'+esc(v)+'</b></div>'
const track=(n,c)=>'<div class="track"><i style="width:'+Math.min(100,Math.max(0,n||0))+'%;--color:'+(c||'var(--idle)')+'"></i></div>'

const params=new URLSearchParams(location.search)
window.currentLang=params.get('lang')||(localStorage.getItem('ao_lang'))||((navigator.language||'').toLowerCase().startsWith('zh')?'zh':'en')
let demoMode=params.get('demo')==='1'||location.protocol==='file:'||location.hostname.endsWith('github.io')
let privacyMode=false
let data=null,mode='room',filter='all',bad=false,prev='',inflight=false,manual=false,focusKey=null
let advData=null,advTimer=null
let history5=[],dbHistory=null,events=[],observed=new Map(),lastAt=0,previousGate=0
let officeConfig={
  ai_coo:{provider:'auto',base_url:'',api_key:'',model:'',preset:'coo',custom_prompt:'',auto_interval_min:0,has_api_key:false},
  prompt_presets:{},
}

const I18N={
  zh:{
    labBtn:'显存沙盘',shareBtn:'分享卡片',connectBtn:'接入员工',approvalBtn:'审批举红牌',burstBtn:'模拟高峰',soundOff:'键盘声效',soundOn:'键盘声开',
    kpiBusy:'此刻忙碌',kpiModels:'AI 模型工位',kpiAgents:'AI 员工工位',kpiHw:'整机负载',ramShort:'内存',
    privacyBtn:'脱敏模式',modeRoom:'工作室',modeList:'清单',
    gIdle:'上方休闲区 = 待命',gLoad:'蓝灯 = 加载/排队',gBusy:'橙灯 = 正在作业',gEmpty:'虚线 = 可扩容空位',
    howToRead:'看懂视图 ›',cooConfig:'配置 API 与提示词',cooRefresh:'重新复盘',
    onDuty:'此刻值班',recentAct:'最近动态',allLink:'全部 ›',
    capTitle:'扩容与空工位',howCalc:'怎么算 ›',addAgentsLabel:'② 可新增员工',
    hwTitle:'硬件与内存守护',memPlanLink:'内存配比 ›',
    footer1:'点击人物或虚线空位查看详情 · 按 Ctrl+K 唤出命令面板',footer2:'100% 纯本地运行 · 零数据上报',
    demoLabel:'切换 4 套模拟硬件场景：',
    presets:['轻量机器人 (0.25核/0.5G)','常规 Agent (1核/2G)','重度批处理 (4核/8G)'],
  },
  en:{
    labBtn:'VRAM Lab',shareBtn:'Share Card',connectBtn:'Add Agent',approvalBtn:'Approval Flag',burstBtn:'Simulate Burst',soundOff:'Sound',soundOn:'Keystrokes On',
    kpiBusy:'Active Now',kpiModels:'Local LLM Desks',kpiAgents:'AI Agent Desks',kpiHw:'System Load',ramShort:'RAM',
    privacyBtn:'Safe Names',modeRoom:'Studio',modeList:'List',
    gIdle:'Top Lounge = Idle',gLoad:'Blue = Loading / Queued',gBusy:'Orange = Working',gEmpty:'Dashed = Open Capacity',
    howToRead:'How it works ›',cooConfig:'API & Prompt',cooRefresh:'Re-audit',
    onDuty:'ON DUTY',recentAct:'Recent Activity',allLink:'All ›',
    capTitle:'Capacity & Empty Desks',howCalc:'Formula ›',addAgentsLabel:'② Addable Agents',
    hwTitle:'Hardware & Guard',memPlanLink:'RAM Plan ›',
    footer1:'Click any worker or dashed desk · Press Ctrl+K / ⌘K for Command Palette',footer2:'100% local · no analytics or phone-home',
    demoLabel:'Try 4 simulated setups:',
    presets:['Light Bot (0.25c / 0.5G)','Standard Agent (1c / 2G)','Heavy Pipeline (4c / 8G)'],
  },
}

const PHYSICS_MODELS=[
  {id:'qwen3-4b',name:'Qwen3 4B',params:4.0,active:4.0,layers:36,kvHeads:8,headDim:128},
  {id:'llama3.1-8b',name:'Llama 3.1 8B',params:8.0,active:8.0,layers:32,kvHeads:8,headDim:128},
  {id:'qwen3-8b',name:'Qwen3 8B',params:8.2,active:8.2,layers:36,kvHeads:8,headDim:128},
  {id:'deepseek-r1-14b',name:'DeepSeek-R1 14B',params:14.8,active:14.8,layers:48,kvHeads:8,headDim:128},
  {id:'gemma4-31b',name:'Gemma 4 31B (Hybrid SWA)',params:31.0,active:31.0,layers:62,globalLayers:12,swaLayers:50,swaWin:1024,kvHeads:16,headDim:128},
  {id:'qwen3-32b',name:'Qwen3 32B',params:32.8,active:32.8,layers:64,kvHeads:8,headDim:128},
  {id:'qwen3-30b-a3b',name:'Qwen3 30B-A3B (MoE)',params:30.5,active:3.3,layers:48,kvHeads:4,headDim:128},
  {id:'llama3.3-70b',name:'Llama 3.3 70B',params:70.6,active:70.6,layers:80,kvHeads:8,headDim:128},
  {id:'qwen3-235b-a22b',name:'Qwen3 235B-A22B (MoE)',params:235.0,active:22.0,layers:94,kvHeads:4,headDim:128},
  {id:'deepseek-r1-671b',name:'DeepSeek-R1 671B (MLA MoE)',params:671.0,active:37.0,layers:61,mlaDim:576},
]
const QUANT_MAP={'Q4_K_M':4.85,'MLX-4bit':4.50,'Q6_K':6.56,'Q8_0':8.50,'BF16':16.0}
const KV_MAP={'FP16':2.0,'Q8_0':1.06,'Q4_0':0.56}
function detectBwGbs(chip,gpu){
  const t=(String(chip||'')+' '+String(gpu||'')).toLowerCase()
  const rules=[[/h100/,3350],[/a100/,1935],[/5090/,1792],[/4090/,1008],[/3090/,936],[/m4\s*ultra/,819],[/m[1-3]\s*ultra/,800],[/4080/,717],[/m4\s*max/,546],[/4070/,504],[/m[1-3]\s*max/,400],[/3060/,360],[/m4\s*pro/,273],[/m[1-3]\s*pro/,200],[/m4\b/,120],[/m[23]\b/,100],[/m1\b/,68]]
  for(const [rx,bw] of rules)if(rx.test(t))return bw
  return 55
}
function simulatePhysicsLocal(mid,quant,ctxK,slots,kvQ,availGb,chip,gpu){
  const sp=PHYSICS_MODELS.find(x=>x.id===mid)||PHYSICS_MODELS[2]
  const bits=QUANT_MAP[quant]||4.85, kvB=KV_MAP[kvQ]||2.0, ctx=ctxK*1024
  const wGb=(sp.params*1e9*(bits/8))/(2**30)
  let kvGb=0
  if(sp.mlaDim)kvGb=(sp.layers*sp.mlaDim*ctx*slots*kvB)/(2**30)
  else if(sp.swaLayers)kvGb=((sp.globalLayers*ctx+sp.swaLayers*Math.min(ctx,sp.swaWin))*2*sp.kvHeads*sp.headDim*kvB*slots)/(2**30)
  else kvGb=(2*sp.layers*sp.kvHeads*sp.headDim*ctx*slots*kvB)/(2**30)
  const ovGb=Math.max(0.35,wGb*0.055), tot=wGb+kvGb+ovGb
  const bw=detectBwGbs(chip,gpu), actGbDec=sp.active*(bits/8)
  const tps=Math.round(Math.min(220,(bw*0.72)/Math.max(actGbDec,0.25))*10)/10
  const after=Math.round((availGb-tot)*10)/10
  return {name:sp.name,wGb:Math.round(wGb*100)/100,kvGb:Math.round(kvGb*100)/100,ovGb:Math.round(ovGb*100)/100,tot:Math.round(tot*100)/100,after,bw,tps,verdict:after>=2?'fits':after>=0?'tight':'oom'}
}
let prevWaitingCount=0

const DEFAULT_PROMPTS_LOCAL={
  coo:{
    name_zh:'AI 首席运营官（默认）',name_en:'AI Chief Operating Officer (Default)',
    prompt:'You are the pragmatic COO of this one-person AI studio. Diagnose saturation, optimal memory allocation per GB, safe expansion headroom, and the single best next action. Return strict JSON: {"badge":"...","score":80,"summary":"...","points":[{"title":"...","text":"..."}]}',
  },
  memory_doctor:{
    name_zh:'Mac / PC 内存防爆医生',name_en:'Memory Guard & OOM Doctor',
    prompt:'You are a Local LLM Memory Optimization Engineer for 16GB-64GB Apple Silicon & consumer GPUs. Flag idle memory hogs with exact ollama stop / lms unload commands, recommend quantization (Q4_K_M / MLX 4-bit) and context limits. Return strict JSON: {"badge":"...","score":72,"summary":"...","points":[{"title":"...","text":"..."}]}',
  },
  throughput:{
    name_zh:'算力压榨教练（大内存）',name_en:'Throughput Maximizer (High RAM)',
    prompt:'You are an AI Infrastructure Coach for 64GB-512GB workstations. Audit idle CPU/VRAM, propose flagship model upgrades and overnight batch pipelines. Return strict JSON: {"badge":"...","score":75,"summary":"...","points":[{"title":"...","text":"..."}]}',
  },
}

const PRESET_SPECS=[
  {cores:0.25,gb:0.5},
  {cores:1.0,gb:2.0},
  {cores:4.0,gb:8.0},
]

function zh(){return window.currentLang==='zh'}
function T(k){return (I18N[zh()?'zh':'en']||I18N.en)[k]||k}
function displayName(o){
  if(!privacyMode)return o.title
  if(o.safeTitle)return o.safeTitle
  if(o.kind==='model')return zh()?'本地模型':'Local Model'
  if(o.kind==='art')return zh()?'视觉生成':'Visual Gen'
  return zh()?'AI 员工':'AI Agent'
}
function displayDetail(o){
  if(!privacyMode)return o.detail||''
  if(o.kind==='model')return (zh()?'本地推理模型':'Local LLM')+(o.gb?' · '+o.gb+' GiB':'')
  if(o.kind==='art')return zh()?'本地图像/视频生成管线':'Local visual generation pipeline'
  return kindLabel(o.kind)
}
function kindLabel(k){
  return zh()?({bot:'常驻机器人',model:'本地大模型',task:'AI 编码/脚本',art:'视觉生成'}[k]||'AI 员工')
             :({bot:'Daemon Bot',model:'Local LLM',task:'Agent / Script',art:'Visual Gen'}[k]||'Worker')
}
function stateText(o){
  if(o.state==='waiting')return zh()?'等你审批':'Needs You'
  if(o.state==='loading'){
    if(zh())return o.raw==='unloading'?'卸载中':o.queue||['queued','waiting'].includes(o.raw)?'排队中':'加载中'
    return o.raw==='unloading'?'Unloading':o.queue||['queued','waiting'].includes(o.raw)?'Queued':'Loading'
  }
  if(o.state!=='busy'){
    return zh()?({idle:'待命',unknown:'待核实',offline:'离线'}[o.state]||'待命')
               :({idle:'Idle',unknown:'Unknown',offline:'Offline'}[o.state]||'Idle')
  }
  if(o.kind==='model'){
    return zh()?({processingPrompt:'读题中',generating:'生成中',generatingTokens:'生成中',embedding:'向量化'}[o.raw]||'推理中')
               :({processingPrompt:'Prompting',generating:'Generating',generatingTokens:'Generating',embedding:'Embedding'}[o.raw]||'Inferring')
  }
  if(o.kind==='art')return zh()?'绘图中':'Rendering'
  return o.cpu==null||!o.cpu?(zh()?'执行中':'Running'):(zh()?'忙 ':'Busy ')+o.cpu+'%'
}
const duration=n=>zh()?(n<60?Math.floor(n)+' 秒':Math.floor(n/60)+' 分 '+Math.floor(n%60)+' 秒'):(n<60?Math.floor(n)+'s':Math.floor(n/60)+'m '+Math.floor(n%60)+'s')
const ageText=t=>{
  if(!data)return '—'
  const n=Math.max(0,data.at-t)
  if(zh())return n<8?'刚刚':n<60?Math.floor(n)+' 秒前':Math.floor(n/60)+' 分钟前'
  return n<8?'just now':n<60?Math.floor(n)+'s ago':Math.floor(n/60)+'m ago'
}
function fmtClock(ts){
  const d=new Date(ts*1000)
  return d.toLocaleTimeString(zh()?'zh-CN':'en-US',{hour12:false,hour:'2-digit',minute:'2-digit',second:'2-digit'})
}

function tierProfile(gpuSafe){
  if(gpuSafe<=12)return {
    tier:'compact',smallLabel:'3B',smallGb:2.4,largeLabel:'7B',largeGb:5.2,
    recZh:'16GB 黄金配比：仅常驻 1 个 7B/8B (Q4_K_M) + 0.3G 向量模型，上下文锁 8k–16k，避免双模型常驻触发交换内存。',
    recEn:'16GB sweet spot: keep 1× 7B/8B (Q4_K_M) + tiny embeddings, cap context at 8k–16k to avoid swap thrashing.',
  }
  if(gpuSafe<=26)return {
    tier:'laptop',smallLabel:'7B',smallGb:5.2,largeLabel:'14B',largeGb:10.0,
    recZh:'24–32GB 黄金配比：1 个 14B 主力推理 (Q4_K_M) + 1 个 7B 快答或按需切换，保留 ≥6GB 给编码 Agent 与 IDE。',
    recEn:'24–32GB sweet spot: 1× 14B primary (Q4_K_M) + 1× 7B fast helper, keeping ≥6GB free for IDE & coding agents.',
  }
  if(gpuSafe<=80)return {
    tier:'workstation',smallLabel:'14B',smallGb:10.5,largeLabel:'32B',largeGb:22.0,
    recZh:'64–96GB 黄金配比：1 个 32B 推理主力 + 1 个 8B 高并发快答 + 向量模型，同时流畅并行 5–8 个编码/自动化 Agent。',
    recEn:'64–96GB sweet spot: 1× 32B reasoner + 1× 8B fast router + embeddings, comfortably running 5–8 agents in parallel.',
  }
  return {
    tier:'studio',smallLabel:'30B',smallGb:35.0,largeLabel:'70B',largeGb:70.0,
    recZh:'128–512GB 工作室配比：旗舰推理 (70B–235B) + 30B 快答 + 向量模型分层常驻，用夜间批处理与多 Agent 把闲置核压满。',
    recEn:'128–512GB studio tier: pair a 70B–235B flagship with a 30B fast responder + embeddings, then saturate spare cores with overnight batches.',
  }
}

function calcCapacity(d){
  const m=d.machine||{}
  const models=d.staff.filter(o=>o.kind==='model')
  const modelWeights=models.reduce((s,o)=>s+(o.gb||0),0)
  const gpuUsed=m.wired!=null?(m.unified!==false?Math.max(m.wired,modelWeights):m.wired):modelWeights*1.2
  const ram=m.ram||16
  const gpuSafe=m.gpu_safe||(ram>=480?355:Math.round(ram*0.68*10)/10)
  const gpuLimit=m.gpu_limit||(ram>=480?384:Math.round(ram*0.75*10)/10)
  const ramAvail=m.avail!=null?m.avail:Math.max(0,ram-(m.used||0))
  const ramUsed=m.used!=null?m.used:Math.max(0,ram-ramAvail)
  const ramPct=Math.min(100,Math.round(ramUsed/Math.max(ram,1)*100))
  const reserve=Math.min(32,Math.max(1.5,ram*0.12))
  const rawGpuAvail=Math.max(0,gpuSafe-gpuUsed)
  const gpuAvail=m.unified!==false?Math.max(0,Math.min(rawGpuAvail,Math.max(0,ramAvail-reserve))):rawGpuAvail
  const gpuPct=Math.min(100,Math.round(gpuUsed/Math.max(gpuSafe,1)*100))
  const tier=tierProfile(gpuSafe)
  const hardPressure=(m.pressure||1)>=2||ramPct>=88
  const smallCap=hardPressure?0:Math.floor(gpuAvail/tier.smallGb)
  const largeCap=hardPressure?0:Math.floor(gpuAvail/tier.largeGb)

  const slotList=models.filter(o=>o.slots>0)
  const totalSlots=slotList.reduce((a,o)=>a+o.slots,0)
  const freeSlots=slotList.reduce((a,o)=>a+(o.state==='idle'?o.slots:0),0)

  const pIdx=Number($('#preset')?.value??1)
  const p=PRESET_SPECS[pIdx]||PRESET_SPECS[1]
  const freeAgents=hardPressure?0:Math.max(0,Math.floor(Math.min(Math.max(0,ramAvail-reserve)/p.gb,Math.max(0,(0.85-(m.cpu||0)/100)*(m.cores||8))/p.cores)))

  const now=d.at||Date.now()/1000
  const idleHogs=models.filter(o=>o.state==='idle'&&(o.gb||0)>=Math.max(3.5,gpuSafe*0.18)&&o.last&&(now-o.last)>600)
  const tight=gpuPct>=80||ramPct>=82||(m.pressure||1)>=2
  const gpuUtil=m.gpu??0
  const gpuComputeHot=gpuUtil>=75
  const gpuComputeFull=gpuUtil>=90

  return {
    gpuUsed:Math.round(gpuUsed*10)/10,gpuSafe,gpuLimit,
    gpuAvail:Math.round(gpuAvail*10)/10,gpuPct,
    gpuUtil,gpuComputeHot,gpuComputeFull,
    modelWeights:Math.round(modelWeights*10)/10,
    tier,smallCap,largeCap,totalSlots,freeSlots,
    ramUsed:Math.round(ramUsed*10)/10,ramAvail:Math.round(ramAvail*10)/10,ramPct,
    freeAgents,preset:p,presetLabel:T('presets')[pIdx]||T('presets')[1],
    idleHogs,tight,
  }
}

function buildLocalAdvice(cap,presetKey){
  const m=data.machine||{}, s=data.staff||[], t=cap.tier
  const busyN=s.filter(o=>o.state==='busy'||o.state==='loading'||o.state==='waiting').length
  const cpu=m.cpu??0, gpu=m.gpu
  const hog=cap.idleHogs[0]
  const unloadCmd=hog?(hog.engine==='ollama'?'ollama stop '+(hog.model_id||hog.id):'lms unload '+(hog.model_id||hog.id)):''

  if(zh()){
    if(presetKey==='memory_doctor'||cap.tight){
      return {
        badge:cap.tight?'内存吃紧 · 立刻防爆':'内存健康 · 防爆体检',
        summary:cap.tight
          ?('真实内存已占 '+cap.ramPct+'%、显存已用 '+cap.gpuPct+'%，继续加载模型或开 Agent 极易卡顿掉速！')
          :('内存压力正常（真实可用 '+Math.round(cap.ramAvail)+' GiB），当前配置无爆内存风险。'),
        points:[
          {title:'内存压力与防爆诊断',text:'真实已用 '+cap.ramUsed+'/'+m.ram+' GiB（可用 '+cap.ramAvail+' GiB），GPU 锁显存 '+cap.gpuUsed+'/'+cap.gpuSafe+' GiB。'+(hog?'揪出闲置大胃王「'+displayName(hog)+'」('+hog.gb+'G)，建议立刻执行 '+unloadCmd+' 腾出空间！':'暂无长时间闲置的僵尸大模型。')},
          {title:'基于你当前内存的最优配比',text:t.recZh},
          {title:'防 OOM 实操处方',text:cap.tight?'① 先卸掉闲置备用模型；② 主力模型切 Q4_K_M / MLX 4-bit 并把上下文从 32k 降到 8k–16k；③ 关闭冗余并发通道，立刻省出 30%–50% 显存。':'当前还有 '+cap.gpuAvail+' GiB 安全显存余量，可平稳再加 +'+cap.smallCap+' 个 '+t.smallLabel+' 模型。'},
        ],
      }
    }
    if(presetKey==='throughput'){
      return {
        badge:'算力压榨 · ROI 复盘',
        summary:'当前还有 '+Math.round(100-cpu)+'% CPU 余量与 '+cap.gpuAvail+' GiB 安全显存——可以把夜班批处理和更强推理大脑接满。',
        points:[
          {title:'闲置算力审计',text:'整机 CPU 仅用 '+cpu+'%、模型并发位余 '+cap.freeSlots+'/'+cap.totalSlots+'，业务区还能再扩 ~'+cap.freeAgents+' 个常驻脚本。'},
          {title:'模型段位升级路径',text:'剩余 '+cap.gpuAvail+' GiB 安全显存足够直接增配 +'+cap.largeCap+' 个 '+t.largeLabel+' 或 +'+cap.smallCap+' 个 '+t.smallLabel+' 模型。'+t.recZh},
          {title:'全天候高产流水线',text:'用 Webhook API（POST /api/report）把夜间批量评测、文档向量同步、自动代码巡检挂进来，让这台机器睡觉时也能干活。'},
        ],
      }
    }
    return {
      badge:busyN===0?'产能空转 · 明显不饱和':'运转健康 · 仍有扩容空间',
      summary:busyN===0
        ?('全员待命、CPU 闲置 '+Math.round(100-cpu)+'%，可随时再挂 +'+cap.smallCap+' 个 '+t.smallLabel+' 模型或自动化任务。')
        :('此刻 '+busyN+' 位员工在线作业，底座负载健康，还可安全扩招 +'+cap.smallCap+' 个 '+t.smallLabel+' 模型与 +'+cap.freeAgents+' 位 AI 员工。'),
      points:[
        {title:'饱和度与真瓶颈',text:'CPU '+cpu+'%、GPU '+(gpu==null?'未采集':gpu+'%')+'，真实内存 '+cap.ramUsed+'/'+m.ram+' GiB（可用 '+cap.ramAvail+' GiB）。'+(busyN===0?'算力完全未吃饱，缺的是持续触发的自动化活。':'并发与内存均在安全区间，无卡脖子。')},
        {title:'现有内存最优配比',text:'已常驻 '+s.filter(o=>o.kind==='model').length+' 个模型锁 '+cap.gpuUsed+'/'+cap.gpuSafe+' GiB 显存。'+t.recZh},
        {title:'扩容预算与下一步',text:'还可加 +'+cap.smallCap+' 个 '+t.smallLabel+'（或 +'+cap.largeCap+' 个 '+t.largeLabel+'）模型，业务区可扩 ~'+cap.freeAgents+' 席。点击右上角「配置 API 与提示词」可接入任意大模型定制你的专属 AI 管家！'},
      ],
    }
  }

  // English version
  if(presetKey==='memory_doctor'||cap.tight){
    return {
      badge:cap.tight?'Memory Tight · OOM Guard':'Memory Healthy',
      summary:cap.tight
        ?('Real RAM at '+cap.ramPct+'% & GPU budget at '+cap.gpuPct+'% — unload idle models before launching more agents.')
        :('Memory pressure is healthy ('+Math.round(cap.ramAvail)+' GiB available) with zero swap risk.'),
      points:[
        {title:'Memory Pressure Diagnosis',text:'Real RAM '+cap.ramUsed+'/'+m.ram+' GiB (avail '+cap.ramAvail+' GiB); GPU wired '+cap.gpuUsed+'/'+cap.gpuSafe+' GiB. '+(hog?'Found idle heavy model "'+displayName(hog)+'" ('+hog.gb+'G) — run '+unloadCmd+' right away!':'No stale memory-hogging models detected.')},
        {title:'Optimal Plan for This RAM',text:t.recEn},
        {title:'Immediate Anti-OOM Steps',text:cap.tight?'1) Unload idle standby models; 2) Switch to Q4_K_M / MLX 4-bit & cap context to 8k–16k; 3) Reduce parallel slots to reclaim 30–50% VRAM instantly.':'Spare VRAM ('+cap.gpuAvail+' GiB) safely fits +'+cap.smallCap+'× '+t.smallLabel+' models.'},
      ],
    }
  }
  return {
    badge:busyN===0?'Underutilized · Ready for Load':'Healthy · Room to Scale',
    summary:busyN===0
      ?(Math.round(100-cpu)+'% CPU idle & '+cap.gpuAvail+' GiB safe VRAM spare — ready for +'+cap.smallCap+'× '+t.smallLabel+' models or batch agents.')
      :(busyN+' active workers running smoothly. Safely fits +'+cap.smallCap+'× '+t.smallLabel+' models & +'+cap.freeAgents+' agents.'),
    points:[
      {title:'Saturation & Bottleneck',text:'CPU '+cpu+'%, GPU '+(gpu==null?'N/A':gpu+'%')+', Real RAM '+cap.ramUsed+'/'+m.ram+' GiB ('+cap.ramAvail+' GiB available). '+(busyN===0?'Compute is mostly idle — feed scheduled automations.':'Parallel load is balanced with healthy margin.')},
      {title:'Best Memory & Model Plan',text:s.filter(o=>o.kind==='model').length+' loaded models using '+cap.gpuUsed+'/'+cap.gpuSafe+' GiB safe VRAM. '+t.recEn},
      {title:'Headroom & Next Action',text:'Fits +'+cap.smallCap+'× '+t.smallLabel+' (or +'+cap.largeCap+'× '+t.largeLabel+') models and ~+'+cap.freeAgents+' agents. Click "API & Prompt" to connect your own LLM key & custom COO prompt!'},
    ],
  }
}

function applyI18n(){
  document.documentElement.lang=zh()?'zh-CN':'en'
  $('#langBtn').textContent=zh()?'EN':'中文'
  document.querySelectorAll('[data-i18n]').forEach(el=>{
    el.textContent=T(el.dataset.i18n)
  })
  $('#demoLabel').textContent=T('demoLabel')
  const sel=$('#preset')
  if(sel){
    const cur=sel.value
    sel.innerHTML=T('presets').map((lbl,i)=>'<option value="'+i+'">'+esc(lbl)+'</option>').join('')
    sel.value=cur
  }
  $('#officeTitle').textContent=zh()?'Agent Office · AI 办公室':'Agent Office'
  officeScene.syncButtons()
}

function logEvent(id,t,title,note,type){
  events.unshift({id,t,title,note,type})
  events.sort((a,b)=>b.t-a.t)
  events.length=Math.min(50,events.length)
}

function activity(d){
  assignAnimals(d.staff)
  const continuity=lastAt&&d.received-lastAt<18
  const curRamPct=calcCapacity(d).ramPct
  if(demoMode&&history5.length===0&&window.AGENT_OFFICE_DEMO?.seedHistory){
    const seeded=window.AGENT_OFFICE_DEMO.seedHistory(d._demoPreset)
    history5=seeded.map(pt=>({at:pt.at,cpu:pt.cpu,ramPct:pt.ramPct,gpu:d.machine.gpu,top:[],busy:[],states:new Map()}))
  }
  history5=history5.filter(h=>d.received-h.at<=7200)
  history5.push({
    at:d.received,cpu:d.machine.cpu,gpu:d.machine.gpu,ramPct:curRamPct,
    top:(d.top||[]).slice(0,3),
    busy:d.staff.filter(o=>o.state==='busy'||o.state==='waiting'||o.state==='loading').map(o=>displayName(o)),
    states:new Map(d.staff.map(o=>[o.id,o.state])),
  })
  if(history5.length>48)history5=history5.slice(-48)
  const next=new Map()
  for(const o of d.staff){
    const samples=history5.map(h=>h.states.get(o.id)).filter(x=>x==='busy'||x==='idle'||x==='loading')
    o.samples=samples.length;o.hits=samples.filter(x=>x==='busy').length
    o.ratio=samples.length?Math.round(100*o.hits/samples.length):null
    const old=continuity?observed.get(o.id):null, stage=o.raw||o.state
    const same=old&&old.state===o.state
    const since=same?old.since:d.received
    o.elapsed=Math.max(0,d.received-since)
    if((!same||old.stage!==stage)&&(old||o.state!=='idle')){
      const st=o.state==='idle'?(zh()?'恢复待命':'Back to lounge'):stateText(o)
      const note=o.kind==='model'?displayDetail(o):kindLabel(o.kind)
      logEvent(o.id,d.at,displayName(o)+' · '+st,note,o.state)
    }
    next.set(o.id,{state:o.state,since,stage})
  }
  const gate=d.gateway?.last
  if(gate&&gate.time>previousGate){
    logEvent(null,gate.time,zh()?'模型推理回执':'Model response',(gate.model||'LLM')+(gate.ms!=null?' · '+(gate.ms/1000).toFixed(1)+'s':''),'gateway')
    previousGate=gate.time
  }
  lastAt=d.received;observed=next
}

const avatar=o=>'<span class="portrait">'+portraitSvg(o)+'</span>'

function eventRows(limit){
  if(!events.length)return '<p class="muted">'+(zh()?'等待状态变化…':'Waiting for live state changes…')+'</p>'
  return events.slice(0,limit).map(e=>{
    const o=e.id&&data.staff.find(x=>x.id===e.id)
    const icon=o?avatar(o):'<span class="eventIcon">↗</span>'
    const attr=o?'data-employee="'+esc(e.id)+'"':'disabled'
    return '<button '+attr+' class="eventRow '+e.type+'">'+icon+
      '<span class="eventText"><strong>'+esc(e.title)+'</strong><small>'+esc(e.note)+'</small></span>'+
      '<time>'+esc(ageText(e.t))+'</time></button>'
  }).join('')
}

function renderMemoryBanner(cap){
  const el=$('#memAlert')
  if(!cap.tight){el.hidden=true;return}
  el.hidden=false
  const hog=cap.idleHogs[0]
  const cmd=hog?(hog.engine==='ollama'?'ollama stop '+(hog.model_id||hog.id):'lms unload '+(hog.model_id||hog.id)):''
  $('#memAlertTitle').textContent=zh()
    ?('内存防爆预警：真实已用 '+cap.ramPct+'% · GPU 占安全线 '+cap.gpuPct+'%')
    :('Memory Guard Alert: Real RAM '+cap.ramPct+'% · GPU Safe Budget '+cap.gpuPct+'%')
  $('#memAlertText').textContent=zh()
    ?(hog?('检测到闲置大胃王「'+displayName(hog)+'」占 '+hog.gb+' GiB，建议立即卸载（'+cmd+'）或降低上下文长度防卡死。'):'当前内存余量仅 '+cap.ramAvail+' GiB，建议先卸载未用模型再启动新 Agent。')
    :(hog?('Idle heavy model "'+displayName(hog)+'" holds '+hog.gb+' GiB. Unload it ('+cmd+') or trim context window to prevent swap thrashing.'):'Only '+cap.ramAvail+' GiB RAM left — trim loaded models before adding more agents.')
  $('#memAlertBtn').textContent=zh()?'查看瘦身处方 ›':'View Fix ›'
}

function updateOverview(cap){
  const s=data.staff, m=data.machine, t=cap.tier
  const busy=s.filter(o=>o.state==='busy'||o.state==='waiting'), loading=s.filter(o=>o.state==='loading'), idle=s.filter(o=>o.state==='idle')
  const working=s.filter(o=>o.state==='busy'||o.state==='waiting'||o.state==='loading')
  const waiting=s.filter(o=>o.state==='waiting')
  if(window.AGENT_OFFICE_SOUND){
    window.AGENT_OFFICE_SOUND.setBusyCount(working.length)
    if(waiting.length>prevWaitingCount)window.AGENT_OFFICE_SOUND.alert()
  }
  prevWaitingCount=waiting.length
  document.title=waiting.length?('⚠️ ('+waiting.length+' '+(zh()?'待审批':'Waiting')+') Agent Office'):(zh()?'Agent Office · AI 办公室':'Agent Office — Visual Command Center & AI COO')
  const models=s.filter(o=>o.kind==='model'), agents=s.filter(o=>o.kind!=='model')

  const kBusy=$('#kpi-busy')
  kBusy.className='kpi kpi-status'+(busy.length?' is-busy':loading.length?' is-load':'')
  $('#kpi-busy-pill').textContent=waiting.length?(zh()?'等你审批':'Needs You'):loading.length&&busy.length?(zh()?(busy.length+' 忙 · '+loading.length+' 排队'):(busy.length+' busy · '+loading.length+' queued')):busy.length?(zh()?'作业中':'Working'):loading.length?(zh()?'加载中':'Queued'):(zh()?'全员待命':'All Idle')
  $('#kpi-busy-val').textContent=working.length?(zh()?working.length+' 位在工位':working.length+' at Desks'):(zh()?'0 人作业':'0 at Desks')
  $('#kpi-busy-sub').textContent=working.length?working.map(displayName).join(zh()?'、':', '):(zh()?idle.length+' 位在休闲廊待命':idle.length+' workers relaxing in lounge')

  $('#kpi-models-val').innerHTML=models.length+(zh()?' 个在岗':' Loaded')+'<span class="'+(cap.smallCap>0?'accent-free':'accent-tight')+'">+'+cap.smallCap+(zh()?' 空位':' '+t.smallLabel)+'</span>'
  const mBadge=$('#kpi-models-free')
  mBadge.textContent=zh()?('显存剩 '+Math.round(cap.gpuAvail)+' GiB'):(Math.round(cap.gpuAvail)+' GiB spare')
  mBadge.className='kpi-badge-ok'+(cap.tight?' tight':'')
  $('#kpi-models-sub').textContent=zh()
    ?('可加 '+cap.smallCap+' 个 '+t.smallLabel+' 或 '+cap.largeCap+' 个 '+t.largeLabel+' · 并发余 '+cap.freeSlots+'/'+cap.totalSlots)
    :('Fits +'+cap.smallCap+'× '+t.smallLabel+' or +'+cap.largeCap+'× '+t.largeLabel+' · '+cap.freeSlots+'/'+cap.totalSlots+' slots free')

  $('#kpi-agents-val').innerHTML=agents.length+(zh()?' 位在岗':' Online')+'<span class="accent-free">+'+cap.freeAgents+(zh()?' 空位':' Open')+'</span>'
  const aBadge=$('#kpi-agents-free')
  aBadge.textContent=cap.presetLabel.split(' ')[0]
  aBadge.className='kpi-badge-ok'+(cap.freeAgents<2?' tight':'')
  $('#kpi-agents-sub').textContent=zh()
    ?('真实可用内存 '+Math.round(cap.ramAvail)+' GiB · '+m.cores+' 核余 '+Math.round(100-(m.cpu||0))+'%')
    :('Real RAM free '+Math.round(cap.ramAvail)+' GiB · '+m.cores+' cores ('+Math.round(100-(m.cpu||0))+'% free)')

  const kHw=$('#kpi-hw')
  if(kHw)kHw.className='kpi kpi-pulse'+(cap.gpuComputeHot?' is-hot':'')
  $('#kpi-route').textContent=cap.gpuComputeHot?(zh()?'🔥 GPU 满载':'🔥 GPU Full'):demoMode?(zh()?'在线演示':'Live Demo'):String(data.route||'local').startsWith('ssh:')?(privacyMode?'Remote SSH':data.route):(zh()?'本机直采':'Local')
  $('#kpi-hw-row').innerHTML=
    '<div><span>CPU</span><strong>'+(m.cpu==null?'—':m.cpu+'%')+'</strong></div>'+
    '<div><span>GPU</span><strong'+(cap.gpuComputeHot?' class="hot"':'')+'>'+(m.gpu==null?'—':m.gpu+'%')+'</strong></div>'+
    '<div><span>'+T('ramShort')+'</span><strong>'+cap.ramPct+'%</strong></div>'
  $('#kpi-hw-sub').textContent=zh()
    ?('真实已用 '+cap.ramUsed+' / '+m.ram+' GiB'+(m.unified?'（统一内存）':''))
    :('Real RAM '+cap.ramUsed+' / '+m.ram+' GiB'+(m.unified?' (Unified)':''))
}

function updateSidebar(cap){
  const s=data.staff, m=data.machine, t=cap.tier
  const b=s.filter(o=>o.state==='busy'||o.state==='waiting'), loading=s.filter(o=>o.state==='loading'), rest=s.filter(o=>o.state==='idle')
  const active=[...s.filter(o=>o.state==='waiting'),...s.filter(o=>o.state==='busy'),...loading].sort((x,y)=>Number(y.state==='waiting')-Number(x.state==='waiting')||Number(y.state==='busy')-Number(x.state==='busy')||Number(y.kind==='model')-Number(x.kind==='model'))

  const headline=active.length?(zh()?active.length+' 位正在工位':active.length+' at Desks'):(zh()?'全员休闲待命':'All Idle')
  const deskRow=o=>{
    const note=o.kind==='model'?displayDetail(o):o.kind==='art'?(zh()?'队列 '+fmt(o.queue)+' 项':'Queue '+fmt(o.queue)):o.cpu!=null?'CPU '+o.cpu+'%':kindLabel(o.kind)
    return '<button class="assignment '+o.state+'" data-employee="'+esc(o.id)+'">'+avatar(o)+
      '<span class="eventText"><strong>'+esc(displayName(o))+'</strong><small>'+esc(note)+'</small></span>'+
      '<span class="progressLabel"><b>'+esc(stateText(o))+'</b><small id="transit-'+animalIndex(o.id)+'"></small><em>'+(o.elapsed>=1?duration(o.elapsed):(zh()?'刚开工':'now'))+'</em></span></button>'
  }
  $('#pulse').className=b.length?'active':loading.length?'warming':''
  $('#pulse').innerHTML='<div class="watchHead"><div><small>'+T('onDuty')+'</small><h2>'+headline+'</h2></div><span class="watch-badge">'+active.length+(zh()?' 在工位 / ':' at desks / ')+rest.length+(zh()?' 待命':' idle')+'</span></div>'+
    (active.length?'<div class="activeWork">'+active.map(deskRow).join('')+'</div>':'<button class="emptyWork" data-open="capacity">'+(zh()?'全员空闲，点此查看还能加多少任务 ›':'Everyone is idle — click to see spare capacity ›')+'</button>')
  $('#recent').innerHTML=eventRows(4)

  // Capacity card
  $('#cap-gpu-label').textContent=zh()?'① 可新增本地模型（GPU 显存）':'① Addable Local Models (VRAM)'
  $('#cap-gpu-pct').textContent=cap.gpuUsed+' / '+cap.gpuSafe+' GiB'
  $('#cap-gpu-bar').innerHTML=track(cap.gpuPct,cap.gpuPct>=80?'var(--warn)':'#1e3a5f')
  $('#cap-model-est').innerHTML=
    '<div class="cap-tiles">'+
      '<div class="cap-tile'+(cap.smallCap===0?' tight':'')+'"><b>+'+cap.smallCap+'</b><span>'+(zh()?'个 '+t.smallLabel+' 模型':'× '+t.smallLabel+' LLM')+'</span><small>'+(zh()?'显存剩 '+cap.gpuAvail+' GiB':cap.gpuAvail+' GiB spare')+'</small></div>'+
      '<div class="cap-tile'+(cap.largeCap===0?' tight':'')+'"><b>+'+cap.largeCap+'</b><span>'+(zh()?'个 '+t.largeLabel+' 模型':'× '+t.largeLabel+' LLM')+'</span><small>~'+t.largeGb+' GiB / ea</small></div>'+
    '</div>'

  const modelSlots=s.filter(o=>o.kind==='model'&&o.slots>0)
  $('#slots').innerHTML=cap.totalSlots
    ?'<div class="row"><span class="muted" style="margin:0">'+(zh()?'已上岗模型请求并发位':'Active model request slots')+'</span><b style="font-size:12.5px">'+cap.freeSlots+' / '+cap.totalSlots+(zh()?' 空闲':' free')+'</b></div>'+
     '<div class="rack">'+modelSlots.map(o=>Array.from({length:o.slots},()=>'<i class="'+(o.state==='busy'?'busy':o.state==='idle'?'free':'')+'" title="'+esc(displayName(o))+' · '+esc(stateText(o))+'"></i>').join('')).join('')+'</div>'
    :'<p class="muted">'+(zh()?'未检测到常驻本地模型，可启动 Ollama 或 LM Studio 自动识别。':'No local LLMs detected yet — start Ollama or LM Studio to auto-discover.')+'</p>'

  $('#estimate').innerHTML='<div>'+(zh()?'约可加 ':'Fits ~')+'<span class="big">'+fmt(cap.freeAgents)+'</span>'+(zh()?' 位':' agents')+'</div>'+
    '<p class="muted">'+(zh()?('按每人 '+cap.preset.cores+' 核、'+cap.preset.gb+' GiB 估算，已预留系统安全缓冲'):('Estimated at '+cap.preset.cores+'c / '+cap.preset.gb+' GiB each with OS safety reserve'))+'</p>'

  // Hardware meters
  const metric=(key,value,n,c)=>'<div class="stat"><span>'+key+'</span><b>'+value+'</b></div>'+track(n,n>=82?'var(--warn)':c)
  $('#meters').innerHTML=
    metric('CPU',m.cpu==null?'—':m.cpu+'%',m.cpu,'#15805d')+
    metric('GPU',m.gpu==null?(zh()?'待接入':'N/A'):m.gpu+'%',m.gpu||0,'#4f6d9a')+
    metric(zh()?'真实内存':'Real RAM',cap.ramUsed+' / '+m.ram+' GiB ('+cap.ramPct+'%)',cap.ramPct,'#c98a2e')+
    '<p class="muted">'+(zh()
      ?('可用 '+cap.ramAvail+' GiB（可回收缓存 '+Math.round(m.cached||0)+' GiB）· 压力：'+({1:'正常',2:'偏高 ⚠️',4:'严重 🔴'}[m.pressure]||'正常'))
      :('Avail '+cap.ramAvail+' GiB (cache '+Math.round(m.cached||0)+' GiB) · Pressure: '+({1:'Normal',2:'Elevated ⚠️',4:'Critical 🔴'}[m.pressure]||'Normal')))+'</p>'

  const spWrap=$('#sparkWrap')
  if(spWrap){
    const dbSeries=(!demoMode&&dbHistory&&Array.isArray(dbHistory.series)&&dbHistory.series.length>=2)?dbHistory.series:null
    const pts=dbSeries
      ?dbSeries.slice(-36).map(r=>({cpu:r.cpu??0,ramPct:r.ram_pct??cap.ramPct}))
      :history5.slice(-24).map(p=>({cpu:p.cpu??0,ramPct:p.ramPct??cap.ramPct}))
    const mkLine=(vals,color)=>{
      if(vals.length<2)return ''
      const step=240/(vals.length-1)
      const d=vals.map((v,i)=>(i===0?'M':'L')+(i*step).toFixed(1)+' '+(31-Math.min(100,Math.max(0,v||0))*0.27).toFixed(1)).join(' ')
      return '<path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>'
    }
    const cpuVals=pts.map(p=>p.cpu)
    const ramVals=pts.map(p=>p.ramPct)
    const peakCpu=dbHistory&&!demoMode?dbHistory.peak_cpu:Math.round(Math.max(...cpuVals,m.cpu||0))
    const peakRam=dbHistory&&!demoMode?dbHistory.peak_ram_pct:Math.round(Math.max(...ramVals,cap.ramPct||0))
    const tagTxt=dbSeries
      ?(zh()?('24h 峰值 CPU '+peakCpu+'% · RAM '+peakRam+'%'):('24h peak · CPU '+peakCpu+'% · RAM '+peakRam+'%'))
      :(pts.length>=2?(zh()?('峰值 CPU '+peakCpu+'% · RAM '+peakRam+'%'):('Peak CPU '+peakCpu+'% · RAM '+peakRam+'%')):(pts.length+' pts'))
    spWrap.innerHTML='<div class="spark-head"><span>'+(zh()?'负载波形（CPU 绿 / 内存 橙）':'Load Sparkline (CPU / RAM)')+'</span><span>'+esc(tagTxt)+'</span></div>'+
      '<svg class="spark-svg" viewBox="0 0 240 34" preserveAspectRatio="none">'+
      '<line x1="0" y1="31" x2="240" y2="31" stroke="#cbd5e1" stroke-width="1"/>'+
      mkLine(ramVals,'#d97706')+mkLine(cpuVals,'#0d7a55')+'</svg>'
  }

  const kv=(k,v)=>'<div class="kv"><span>'+k+'</span><b title="'+esc(v)+'">'+esc(v)+'</b></div>'
  $('#trafficBody').innerHTML=
    kv(zh()?'架构模式':'Memory Type',m.unified?(zh()?'统一内存':'Unified RAM'):(m.gpu_name||'Dedicated GPU'))+
    kv(zh()?'安全红线':'Safe GPU Cap',cap.gpuSafe+' / '+cap.gpuLimit+' GiB')+
    kv(zh()?'当前档位':'Hardware Tier',cap.tier.smallLabel+' / '+cap.tier.largeLabel)+
    kv(zh()?'数据来源':'Data Source',demoMode?'Demo':'Local Read-Only')

  renderCooPanel(cap)
}

function renderCooPanel(cap){
  const badgeEl=$('#coo-badge'), sumEl=$('#coo-summary'), ptsEl=$('#coo-points'), metaEl=$('#coo-meta'), btn=$('#cooRefresh')
  if(!badgeEl||!data)return
  const presetKey=officeConfig.ai_coo?.preset||'coo'
  const aiReady=advData&&advData.status==='ready'&&advData.data&&Array.isArray(advData.data.points)
  const loading=advData&&advData.status==='loading'
  const view=aiReady?advData.data:buildLocalAdvice(cap,presetKey)
  badgeEl.className='coo-pill'+(cap.tight?' warn':loading?' busy':'')
  badgeEl.textContent=view.badge||'AI COO'
  sumEl.textContent=view.summary||''
  ptsEl.innerHTML=(view.points||[]).slice(0,3).map(pt=>
    '<div class="coo-card"><h3><i></i>'+esc(pt.title)+'</h3><p>'+esc(pt.text)+'</p></div>'
  ).join('')
  if(loading){
    metaEl.textContent=zh()?'AI 管家正在深度分析…':'AI COO analyzing…'
    btn.disabled=true
  }else if(aiReady&&advData.mode==='llm'){
    metaEl.textContent=(zh()?'由 ':'By ')+advData.model_full+' · '+advData.elapsed+'s'
    btn.disabled=false
  }else{
    const pName=(DEFAULT_PROMPTS_LOCAL[presetKey]||{})[zh()?'name_zh':'name_en']||'AI COO'
    metaEl.textContent=zh()?('内置算力管家 · '+pName+'（可接任意 API）'):('Built-in Engine · '+pName+' (API Ready)')
    btn.disabled=false
  }
}

async function pollAdvice(force=false){
  if(demoMode){
    const ai=officeConfig.ai_coo||{}
    if(force&&ai.provider==='openai'&&ai.base_url&&ai.api_key&&data){
      // Optional direct browser API test in Demo mode when user explicitly fills API key
      advData={status:'loading'}
      renderCooPanel(calcCapacity(data))
      try{
        const url=ai.base_url.replace(/\/+$/,'')+(ai.base_url.endsWith('/chat/completions')?'':'/chat/completions')
        const cap=calcCapacity(data)
        const preset=(DEFAULT_PROMPTS_LOCAL[ai.preset||'coo']||DEFAULT_PROMPTS_LOCAL.coo).prompt
        const sys=(ai.custom_prompt||'').trim()||preset
        const t0=performance.now()
        const r=await fetch(url,{
          method:'POST',
          headers:{'Content-Type':'application/json','Authorization':'Bearer '+ai.api_key},
          body:JSON.stringify({
            model:ai.model||'gpt-4o-mini',temperature:0.4,max_tokens:1200,
            messages:[
              {role:'system',content:sys+(zh()?'\nRespond in concise Simplified Chinese JSON.':'\nRespond in concise English JSON.')},
              {role:'user',content:JSON.stringify({machine:data.machine,capacity:cap,staff:data.staff.map(o=>({title:o.title,kind:o.kind,state:o.state,gb:o.gb,cpu:o.cpu}))})}
            ]
          })
        })
        const j=await r.json()
        const raw=String(j.choices?.[0]?.message?.content||'').replace(/<think>[\s\S]*?<\/think>/g,'')
        const m=raw.match(/\{[\s\S]*\}/)
        if(!m)throw new Error('Invalid JSON from API')
        advData={status:'ready',mode:'llm',model_full:(ai.model||'API')+' (API)',data:JSON.parse(m[0]),elapsed:((performance.now()-t0)/1000).toFixed(1)}
      }catch(e){
        advData={status:'ready',mode:'rules',data:buildLocalAdvice(calcCapacity(data),ai.preset||'coo'),error:String(e.message||e)}
      }
      renderCooPanel(calcCapacity(data))
      return
    }
    advData=null
    if(data)renderCooPanel(calcCapacity(data))
    return
  }

  try{
    const r=await fetch('/api/advice?lang='+(zh()?'zh':'en')+(force?'&refresh=1':''),{cache:'no-store'})
    advData=await r.json()
    if(data)renderCooPanel(calcCapacity(data))
    if(advData.status==='loading'){clearTimeout(advTimer);advTimer=setTimeout(()=>pollAdvice(false),1800)}
  }catch(e){}
}

function draw(){
  if(!data)return
  const f=data.staff
  assignAnimals(f)
  const cap=calcCapacity(data)
  renderMemoryBanner(cap)
  updateOverview(cap)
  updateSidebar(cap)

  const groups={
    all:f,busy:f.filter(o=>o.state==='busy'||o.state==='waiting'),loading:f.filter(o=>o.state==='loading'),
    idle:f.filter(o=>o.state==='idle'),alert:f.filter(o=>!['busy','idle','loading','waiting'].includes(o.state)),
  }
  const fNames=zh()?{all:'全员',busy:'作业',loading:'排队',idle:'待命',alert:'离线'}:{all:'All',busy:'Working',loading:'Queued',idle:'Idle',alert:'Offline'}
  const navHtml=Object.entries(groups).filter(([k,v])=>k!=='alert'||v.length||filter==='alert').map(([k,v])=>
    '<button data-filter="'+k+'" class="'+(k===filter?'on ':'')+(k==='alert'?'unknown':k)+'">'+
    (k==='all'?'':'<i class="dot"></i>')+fNames[k]+' <b>'+v.length+'</b></button>'
  ).join('')
  if($('#filters').innerHTML!==navHtml)$('#filters').innerHTML=navHtml

  $('#people').className=mode
  document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('on',b.dataset.mode===mode))
  const list=[...groups[filter]].sort((a,b)=>Number(b.state==='busy')-Number(a.state==='busy')||Number(b.state==='loading')-Number(a.state==='loading'))

  if(mode==='room'){prev='';officeScene.draw($('#people'),f,list,filter,cap);return}
  officeScene.list()
  const sig=JSON.stringify([mode,filter,window.currentLang,privacyMode,list.map(o=>[o.id,o.title,o.state,o.cpu])])
  if(prev===sig)return
  prev=sig

  const rowHtml=o=>{
    const extra=o.kind==='model'?(o.gb?o.gb+' GiB · ':'')+(o.slots?o.slots+(zh()?' 并发 · ':' slots · '):''):''
    return '<button data-seat="'+esc(o.id)+'" class="item '+o.state+'">'+avatar(o)+
      '<span><b class="cut">'+esc(displayName(o))+'</b><small class="cut">'+esc(extra+displayDetail(o))+'</small></span>'+
      '<small class="cut">'+esc(kindLabel(o.kind))+'</small>'+
      '<span class="load-wrap"><span class="tag"><i class="dot"></i>'+esc(stateText(o))+'</span></span></button>'
  }
  const mList=list.filter(o=>o.kind==='model'), aList=list.filter(o=>o.kind!=='model')
  let html=''
  if(mList.length)html+='<div class="list-group-title">'+(zh()?'AI 模型区':'Local LLMs')+' ('+mList.length+')</div>'+mList.map(rowHtml).join('')
  if(aList.length)html+='<div class="list-group-title">'+(zh()?'AI 员工区':'AI Agents & Scripts')+' ('+aList.length+')</div>'+aList.map(rowHtml).join('')
  $('#people').innerHTML=html||'<div class="empty">'+(zh()?'当前没有匹配员工。':'No workers match this filter.')+'</div>'
}

function render(){
  draw()
  const m=data.machine
  $('#spec').textContent=m.chip+' · '+m.cores+(zh()?' 核 · ':' cores · ')+Math.round(m.ram)+' GiB '+(m.unified?(zh()?'统一内存':'Unified RAM'):'RAM')
  $('#time').textContent=fmtClock(data.at)
  $('#online').textContent=bad?(zh()?'重连中':'Reconnecting'):demoMode?(zh()?'互动演示':'Interactive Demo'):(zh()?'实时在线':'Live')
  $('#online').className=bad?'':'ok'
  document.body.classList.toggle('stale',bad)
  $('#modeBadge').textContent=demoMode?'DEMO':bad?'OFFLINE':'LIVE'
  $('#modeBadge').className='ver-tag'+(demoMode||bad?' demo':'')
  $('#demoBar').hidden=!demoMode

  $('#jobs').innerHTML=(data.jobs||[]).map((j,i)=>{
    const pct=Math.floor(j.done/Math.max(j.total,1)*100)
    return '<div class="job-row"><span class="job-meta"><strong>'+esc(j.name)+'</strong><small>'+fmt(j.done)+' / '+fmt(j.total)+'</small></span><span class="job-prog">'+track(pct)+'<b>'+pct+'%</b></span></div>'
  }).join('')

  $('#infra').innerHTML='<b>'+(zh()?'已探测引擎':'Detected Engines')+'</b>'+(data.infra||[]).map(([name,on])=>
    '<span class="'+(on?'':'bad')+'"><i class="dot" style="--status:'+(on?'var(--idle)':'#94a3b8')+'"></i> '+esc(name)+'</span>'
  ).join('')+'<div class="push"></div><button class="link" id="process">'+(zh()?'进程排行 ›':'Top Processes ›')+'</button>'
}

// =========================================================================
// Share Card PNG Generator (100% browser-side, 2x Retina, privacy-safe!)
// =========================================================================
async function buildShareCardDataUrl(anonymize){
  const prevPriv=privacyMode, prevMode=mode
  if(mode!=='room'||anonymize!==privacyMode){mode='room';privacyMode=anonymize;draw()}
  const svgEl=$('#studioSvg')
  if(!svgEl){privacyMode=prevPriv;mode=prevMode;draw();return null}
  const clone=svgEl.cloneNode(true)
  clone.setAttribute('width','1120');clone.setAttribute('height','700')
  const cssText=`.desk-unit.is-busy .desk-halo{fill:#fff3e6;stroke:#ea580c;stroke-width:2.5}.desk-unit.is-load .desk-halo{fill:#eaf2ff;stroke:#2563eb;stroke-width:2.5}.desk-unit .screen-live{opacity:0}.desk-unit.is-busy .screen-live,.desk-unit.is-load .screen-live{opacity:1}.idleCaption{opacity:0}`
  const stEl=document.createElementNS('http://www.w3.org/2000/svg','style')
  stEl.textContent=cssText
  clone.insertBefore(stEl,clone.firstChild)
  const xml=new XMLSerializer().serializeToString(clone)
  const imgUrl='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(xml)

  const img=new Image()
  await new Promise((res,rej)=>{img.onload=res;img.onerror=rej;img.src=imgUrl})

  const W=1200, H=850, scale=2
  const canvas=document.createElement('canvas')
  canvas.width=W*scale; canvas.height=H*scale
  const ctx=canvas.getContext('2d')
  ctx.scale(scale,scale)

  // Clean card frame
  ctx.fillStyle='#e9edf0'; ctx.fillRect(0,0,W,H)
  ctx.fillStyle='#ffffff'; ctx.beginPath(); ctx.roundRect(20,18,W-40,H-36,20); ctx.fill()
  ctx.strokeStyle='#cbd5e1'; ctx.lineWidth=1.5; ctx.stroke()

  // Header band
  const cap=calcCapacity(data), m=data.machine
  ctx.fillStyle='#0f2928'; ctx.beginPath(); ctx.roundRect(40,34,40,40,10); ctx.fill()
  ctx.fillStyle='#34d399'; ctx.beginPath(); ctx.arc(71,43,4.5,0,Math.PI*2); ctx.fill()
  ctx.fillStyle='#ffffff'; ctx.beginPath(); ctx.arc(58,49,5.5,0,Math.PI*2); ctx.fill()
  ctx.fillRect(49,61,20,4)

  ctx.fillStyle='#0f172a'; ctx.font='800 22px system-ui,sans-serif'
  ctx.fillText(zh()?'Agent Office · 我的 AI 办公室':'Agent Office — My Local AI Studio',92,55)
  ctx.fillStyle='#475569'; ctx.font='600 13px system-ui,sans-serif'
  ctx.fillText(m.chip+' · '+m.cores+(zh()?' 核 · ':'c · ')+Math.round(m.ram)+' GiB · CPU '+m.cpu+'% · '+(zh()?'真实内存 ':'RAM ')+cap.ramPct+'%',92,74)

  // Right KPI pills
  const busyN=data.staff.filter(o=>o.state==='busy'||o.state==='waiting'||o.state==='loading').length
  const pill=(x,bg,fg,txt)=>{
    ctx.fillStyle=bg; ctx.beginPath(); ctx.roundRect(x,40,148,32,16); ctx.fill()
    ctx.fillStyle=fg; ctx.font='800 13px system-ui,sans-serif'; ctx.textAlign='center'
    ctx.fillText(txt,x+74,60); ctx.textAlign='left'
  }
  pill(W-348,'#fff1e6','#c2410c',zh()?(busyN+' 位员工正在作业'):(busyN+' Workers Active'))
  pill(W-188,'#e5f7ef','#0b6b49',zh()?('还能加 +'+cap.smallCap+' 个 '+cap.tier.smallLabel):('Fits +'+cap.smallCap+'× '+cap.tier.smallLabel))

  // Draw live studio canvas
  ctx.save()
  ctx.beginPath(); ctx.roundRect(40,92,1120,700,14); ctx.clip()
  ctx.drawImage(img,40,92,1120,700)
  ctx.restore()

  // Footer
  ctx.fillStyle='#475569'; ctx.font='600 12.5px system-ui,sans-serif'
  ctx.fillText(zh()?'开源项目 github.com/jeffkk23/agent-office  ·  一键把本机大模型与 AI Agent 变成可视化办公室':'Open Source: github.com/jeffkk23/agent-office  ·  Live Command Center & Memory Guard for Local AI',42,824)

  privacyMode=prevPriv; mode=prevMode
  if(anonymize!==prevPriv||prevMode!=='room')draw()
  return canvas.toDataURL('image/png')
}

// =========================================================================
// Dialogs (Worker Details, Memory Guard Plan, AI COO Config, Share Card, Add Agent)
// =========================================================================
async function detail(key){
  focusKey=key
  let title='',body='',hero=''
  const cap=data?calcCapacity(data):{gpuUsed:0,gpuSafe:16,gpuLimit:16,gpuAvail:16,gpuPct:0,modelWeights:0,tier:tierProfile(16),smallCap:0,largeCap:0,totalSlots:0,freeSlots:0,ramUsed:0,ramAvail:16,ramPct:0,freeAgents:0,presetLabel:'',idleHogs:[],tight:false}
  const m=data?.machine||{ram:16,chip:'',gpu_name:''}

  if(key==='cooConfig'){
    title=zh()?'⚙️ 配置 AI COO 管家（API 与提示词）':'⚙️ Configure AI COO (API & Prompt)'
    const ai=officeConfig.ai_coo||{}
    const pKey=ai.preset||'coo'
    const presetObj=DEFAULT_PROMPTS_LOCAL[pKey]||DEFAULT_PROMPTS_LOCAL.coo
    body='<p>'+(zh()?'默认零成本优先调本机空闲 Ollama/LM Studio，也可接任意 OpenAI 兼容 API（DeepSeek / OpenAI / OpenRouter / 硅基流动 / 本地网关），并自由编写管理提示词。':'Automatically uses free local Ollama/LM Studio models first, or connect any OpenAI-compatible API and customize the system prompt.')+'</p>'+
      '<form id="cooForm" class="form-grid">'+
        '<div class="form-row2">'+
          '<div class="field"><label>'+(zh()?'推理引擎':'Provider')+'</label>'+
            '<select name="provider">'+
              '<option value="auto"'+(ai.provider==='auto'?' selected':'')+'>'+(zh()?'自动（本机模型优先）':'Auto (Local LLM First)')+'</option>'+
              '<option value="openai"'+(ai.provider==='openai'?' selected':'')+'>OpenAI-Compatible API</option>'+
              '<option value="rules"'+(ai.provider==='rules'?' selected':'')+'>'+(zh()?'仅内置规则引擎（零耗时）':'Built-in Rules Only (Instant)')+'</option>'+
            '</select></div>'+
          '<div class="field"><label>'+(zh()?'管家角色模板':'Advisor Persona')+'</label>'+
            '<select name="preset" id="cooPresetSel">'+
              Object.entries(DEFAULT_PROMPTS_LOCAL).map(([k,v])=>'<option value="'+k+'"'+(k===pKey?' selected':'')+'>'+esc(zh()?v.name_zh:v.name_en)+'</option>').join('')+
            '</select></div>'+
        '</div>'+
        '<div class="form-row2">'+
          '<div class="field"><label>API Base URL</label><input name="base_url" placeholder="https://api.openai.com/v1" value="'+esc(ai.base_url||'')+'"></div>'+
          '<div class="field"><label>'+(zh()?'模型名称':'Model Name')+'</label><input name="model" placeholder="gpt-4o-mini / deepseek-chat" value="'+esc(ai.model||'')+'"></div>'+
        '</div>'+
        '<div class="form-row2">'+
          '<div class="field"><label>API Key ('+(demoMode?(zh()?'Demo 模式由浏览器直连目标接口':'Demo: browser calls endpoint directly'):(zh()?'仅存本机 config.local.json':'local config.local.json only'))+')</label><input type="password" name="api_key" placeholder="'+(ai.has_api_key?'•••••••• (saved)':'sk-...')+'" value="'+(ai.has_api_key?'__KEEP__':'')+'"></div>'+
          '<div class="field"><label>'+(zh()?'自动巡检周期':'Auto Audit Interval')+'</label>'+
            '<select name="auto_interval_min">'+
              '<option value="0"'+(Number(ai.auto_interval_min)===0?' selected':'')+'>'+(zh()?'仅启动与手动触发':'Startup & Manual Only')+'</option>'+
              '<option value="15"'+(Number(ai.auto_interval_min)===15?' selected':'')+'>'+(zh()?'每 15 分钟自动复盘':'Every 15 minutes')+'</option>'+
              '<option value="60"'+(Number(ai.auto_interval_min)===60?' selected':'')+'>'+(zh()?'每 60 分钟自动复盘':'Every 60 minutes')+'</option>'+
            '</select></div>'+
        '</div>'+
        '<div class="field"><label>'+(zh()?'自定义管理提示词（留空则使用上方角色模板）':'Custom System Prompt (leave blank to use template)')+'</label>'+
          '<textarea name="custom_prompt" id="cooPromptBox" placeholder="'+esc(presetObj.prompt)+'">'+esc(ai.custom_prompt||'')+'</textarea></div>'+
        '<div class="btn-bar">'+
          '<button type="button" class="btn-secondary" id="fillPresetBtn">'+(zh()?'填入模板提示词':'Load Template')+'</button>'+
          '<button type="submit" class="btn-primary">'+(zh()?'保存并立即复盘':'Save & Run Audit')+'</button>'+
        '</div>'+
      '</form>'
  }else if(key==='share'){
    title=zh()?'📷 导出高清分享卡片':'📷 Export High-Res Share Card'
    body='<p>'+(zh()?'纯浏览器本地渲染 2x 高清 PNG，可一键开启隐私脱敏，直接发朋友圈、即刻、小红书或 X。':'Rendered 100% locally at 2x Retina. Toggle safe names to anonymize private projects before sharing on X / WeChat.')+'</p>'+
      '<label style="display:flex;align-items:center;gap:8px;margin:8px 0"><input type="checkbox" id="shareAnon" checked> '+(zh()?'自动隐私脱敏（隐藏私密项目/脚本名）':'Anonymize private project & script names')+'</label>'+
      '<img id="shareImg" class="share-preview" alt="Share card preview">'+
      '<div class="btn-bar"><button class="btn-primary" id="downloadShareBtn">'+(zh()?'⬇ 下载 2x 高清 PNG':'⬇ Download 2x PNG')+'</button></div>'
  }else if(key==='vramLab'){
    title=zh()?'🧮 本地大模型显存 × KV Cache × 速度物理沙盘':'🧮 Local LLM VRAM, KV-Cache & tok/s Physics Lab'
    body='<p>'+(zh()?'按真实 Transformer 架构（GQA/MLA 注意力头、MoE 激活参数）与你的芯片显存带宽，实时测算再加一个模型会不会爆内存、跑多快：':'Exact Transformer weights + KV-Cache + memory-bandwidth decode speed simulator tailored to your live headroom:')+'</p>'+
      '<div class="form-grid" id="labForm">'+
        '<div class="form-row2">'+
          '<div class="field"><label>'+(zh()?'选择要测试的模型':'Model Architecture')+'</label><select id="labModel">'+
            PHYSICS_MODELS.map((pm,idx)=>'<option value="'+pm.id+'"'+(idx===5?' selected':'')+'>'+esc(pm.name)+'</option>').join('')+
          '</select></div>'+
          '<div class="field"><label>'+(zh()?'权重精度 / 量化':'Weight Quantization')+'</label><select id="labQuant">'+
            Object.keys(QUANT_MAP).map(q=>'<option value="'+q+'">'+q+'</option>').join('')+
          '</select></div>'+
        '</div>'+
        '<div class="form-row2">'+
          '<div class="field"><label>'+(zh()?'上下文窗口：':'Context Window: ')+'<b id="labCtxLbl">16K</b></label><input type="range" id="labCtx" min="4" max="128" step="4" value="16"></div>'+
          '<div class="field"><label>'+(zh()?'并发槽位：':'Parallel Slots: ')+'<b id="labSlotsLbl">2</b></label><input type="range" id="labSlots" min="1" max="8" step="1" value="2"></div>'+
        '</div>'+
        '<div class="field"><label>'+(zh()?'KV Cache 精度':'KV Cache Precision')+'</label><select id="labKv">'+
          '<option value="FP16">FP16 (Default · Full Precision)</option><option value="Q8_0">Q8_0 (Saves ~47% KV RAM)</option><option value="Q4_0">Q4_0 (Saves ~72% KV RAM)</option>'+
        '</select></div>'+
      '</div>'+
      '<div id="labOut"></div>'
  }else if(key==='cmdk'){
    title=zh()?'⌘K 快捷命令面板':'⌘K Command Palette'
    body='<input class="cmdk-input" id="cmdkInput" placeholder="'+(zh()?'输入员工名或功能（如：沙盘、防爆、音效、审批、分享）…':'Search workers or commands (VRAM lab, sound, share, approval)…')+'" autocomplete="off">'+
      '<div class="cmdk-list" id="cmdkList"></div>'
  }else if(key==='connect'){
    title=zh()?'＋ 接入你的 Agent 与 Claude Code 白盒 Hook':'＋ Connect Any Agent & Claude Code White-Box Hooks'
    const baseOrigin=demoMode?'http://127.0.0.1:18942':location.origin
    const curlCmd=`curl -X POST ${baseOrigin}/api/report \\\n  -H "Content-Type: application/json" \\\n  -d '{"id":"research-bot","title":"Research Bot","state":"busy","task":"Analyzing 20 papers"}'`
    body='<h3>'+(zh()?'方式 1：一条命令开启 Claude Code「等你审批举红牌」':'Option 1: 1-Command Claude Code White-Box Hooks')+'</h3>'+
      '<p>'+(zh()?'安装后，办公室里的小人能实时显示 Claude 正在改哪个文件；一旦卡在弹窗等你点批准，小人立刻在工位举红牌并响提示音！':'Shows exact live tool actions ("Editing auth.ts") and raises a flashing red badge when Claude pauses waiting for your permission.')+'</p>'+
      '<div class="code-box">python office.py --install-hooks</div>'+
      '<h3>'+(zh()?'方式 2：任意脚本一行 Webhook 打卡':'Option 2: 1-Line Webhook Check-In for Any Script')+'</h3>'+
      '<div class="code-box">'+esc(curlCmd)+'</div>'+
      '<div class="btn-bar">'+
        '<button class="btn-secondary" id="testWaitBtn">'+(zh()?'🚨 模拟审批举红牌':'🚨 Simulate Approval Flag')+'</button>'+
        '<button class="btn-primary" id="testCheckinBtn">'+(zh()?'⚡ 召唤新员工上班':'⚡ Summon Test Agent')+'</button>'+
      '</div>'
  }else if(key==='memoryGuard'){
    title=zh()?'🧯 内存防爆管家 & 全档位最优模型配比':'🧯 Memory Guard & Golden RAM Lineup'
    const hog=cap.idleHogs[0]
    const cmd=hog?(hog.engine==='ollama'?'ollama stop '+(hog.model_id||hog.id):'lms unload '+(hog.model_id||hog.id)):''
    const ramNow=Math.round(m.ram||16)
    const tiers=[
      {max:20, name:'16 GB', planZh:'1× 7B/8B (Q4_K_M) + 0.3G 向量 · 上下文 ≤16k', planEn:'1× 7B/8B (Q4_K_M) + Embeddings · ctx ≤16k'},
      {max:40, name:'24–32 GB', planZh:'1× 14B (Q4_K_M) + 1× 7B 快答 · 留 ≥8G 给编码 Agent', planEn:'1× 14B (Q4_K_M) + 1× 7B Fast · keep ≥8G for IDE/Agents'},
      {max:100,name:'64–96 GB', planZh:'1× 32B 推理主力 + 1× 8B 快答 + 向量 · 并行 6+ Agent', planEn:'1× 32B Reasoner + 1× 8B Router + Embed · 6+ Agents'},
      {max:9999,name:'128–512 GB',planZh:'1× 70B–235B 旗舰 + 30B 快答 + 向量 · 夜间全自动批处理', planEn:'1× 70B–235B Flagship + 30B Fast + Embed · batch pipelines'},
    ]
    let matched=false
    const tableHtml='<div class="tier-table">'+tiers.map(t=>{
      const isMe=!matched&&ramNow<=t.max
      if(isMe)matched=true
      return '<div class="tier-row'+(isMe?' is-me':'')+'"><b>'+t.name+(isMe?(zh()?'（你的机器）':' (You)'):'')+'</b><span>'+esc(zh()?t.planZh:t.planEn)+'</span></div>'
    }).join('')+'</div>'

    body=stat(zh()?'物理内存 / GPU 安全线':'Total RAM / Safe GPU',m.ram+' GiB / '+cap.gpuSafe+' GiB')+
      stat(zh()?'真实已用 / 真实可用':'Real Used / Available',cap.ramUsed+' GiB / '+cap.ramAvail+' GiB')+
      stat(zh()?'当前 GPU 已锁显存':'Locked GPU VRAM',cap.gpuUsed+' GiB ('+cap.gpuPct+'%)')+
      (hog?'<h3>'+(zh()?'⚡ 立刻可释放的闲置显存':'⚡ Instant Reclaimable VRAM')+'</h3><p>'+esc(displayName(hog))+' ('+hog.gb+' GiB)</p><div class="cmd-row"><span class="cmd-chip">'+esc(cmd)+'</span><button type="button" class="btn-secondary copy-cmd" data-copy="'+esc(cmd)+'">'+(zh()?'📋 复制命令':'📋 Copy')+'</button>'+(!demoMode&&!String(data.route||'').startsWith('ssh:')?'<button type="button" class="btn-primary" id="unloadHogBtn" data-eng="'+esc(hog.engine)+'" data-mid="'+esc(hog.model_id||'')+'">'+(zh()?'🧹 确认卸载释放显存':'🧹 Unload Now')+'</button>':'')+'</div>':'')+
      '<h3>'+(zh()?'本地大模型 × 内存黄金配比表（已高亮你当前档位）':'Local LLM × RAM Golden Matrix (Your Tier Highlighted)')+'</h3>'+
      tableHtml+
      '<h3>'+(zh()?'为什么比系统监控准？':'Why This Beats Generic Monitors')+'</h3>'+
      '<p>'+(zh()?'macOS 默认把可随时回收的磁盘缓存算进占用。本工具按 Anonymous + Wired + Compressed 核算真实可用内存，并给统一内存按 68%–75% 划安全红线，提前拦住 Swap 卡死。':'Agent Office mirrors macOS Activity Monitor (Anonymous + Wired + Compressed) and sets a safe VRAM ceiling so you never hit swap thrashing.')+'</p>'
  }else if(key==='capacity'){
    title=zh()?'扩容与空工位账本':'Capacity & Empty Desk Formula'
    const t=cap.tier
    body=stat(zh()?'GPU 硬顶 / 安全红线':'GPU Hard Cap / Safe Cap',cap.gpuLimit+' GiB / '+cap.gpuSafe+' GiB')+
      stat(zh()?'已锁显存（权重 '+cap.modelWeights+'G）':'Locked VRAM (weights '+cap.modelWeights+'G)',cap.gpuUsed+' GiB')+
      stat(zh()?'安全显存剩余':'Spare Safe VRAM',cap.gpuAvail+' GiB')+
      stat(zh()?'约可再加载本地模型':'Addable Local Models','+'+cap.smallCap+'× '+t.smallLabel+' / +'+cap.largeCap+'× '+t.largeLabel)+
      stat(zh()?'真实可用内存':'Real Available RAM',cap.ramAvail+' GiB')+
      stat(zh()?'约可新增员工':'Addable AI Agents','+'+fmt(cap.freeAgents)+' ('+cap.presetLabel+')')
  }else if(key==='process'){
    title=zh()?'高负载进程排行':'Top Resource Processes'
    body=(data?.top||[]).map(([pid,n,val,unit])=>stat(n+' · PID '+pid,val+' '+(unit||'%'))).join('')||'<p class="muted">—</p>'
  }else if(key==='records'){
    title=zh()?'最近动态（近 50 条）':'Recent Activity (Last 50)'
    body=eventRows(50)
  }else if(key==='guide'||key==='help'){
    title=zh()?'怎么一眼看懂 Agent Office':'How Agent Office Works'
    body='<p><b>1. '+(zh()?'0.2 秒忙闲分离':'0.2-Second Busy/Idle Separation')+'：</b>'+(zh()?'待命员工全部在上方茶水间/客厅/静读间放松；一旦开工，立刻小跑冲回工位并点亮橙色/蓝色聚光框。':'Idle agents relax in the top lounge; the moment a task starts, they sprint to their desk and light up orange/blue.')+'</p>'+
      '<p><b>2. '+(zh()?'动态虚线空工位':'Dynamic Dashed Open Desks')+'：</b>'+(zh()?'不是死图！每个虚线框都是根据你电脑真实剩余显存与 CPU 实时算出来的可扩容名额，16GB 到 512GB 自动换档。':'Every dashed desk is computed live from your real spare VRAM and CPU cores—auto-scaling from 16GB laptops to 512GB studios.')+'</p>'+
      '<p><b>3. '+(zh()?'可接任意 API 的 AI COO 管家':'Configurable AI COO')+'：</b>'+(zh()?'内置规则引擎零成本即用，也能免费连本机 Ollama/LM Studio 或你自己的 API Key + 自定义提示词做深度资源复盘。':'Works out-of-the-box for free, or plug in any OpenAI-compatible API and custom system prompt.')+'</p>'
  }else{
    const o=data.staff.find(x=>'seat:'+x.id===key)
    if(o){
      hero='<div class="dialog-hero">'+avatar(o)+'<div><h2>'+esc(displayName(o))+'</h2><small>'+esc(kindLabel(o.kind))+' · '+esc(stateText(o))+'</small></div></div>'
      body='<p>'+esc(displayDetail(o))+'</p>'
      if(o.kind==='model'){
        body+=stat(zh()?'引擎状态':'Engine Status',o.raw||o.state)+
          stat(zh()?'模型体积':'Weight Size',(o.gb||0)+' GiB')+
          stat(zh()?'并发通道':'Parallel Slots',o.slots||1)+
          stat(zh()?'上下文长度':'Context Length',fmt(o.context))
      }else{
        if(o.pid)body+=stat('PID',o.pid)
        if(o.cpu!=null)body+=stat('CPU',o.cpu+'%')
        if(o.mb!=null)body+=stat(zh()?'内存占用':'Memory',o.mb+' MiB')
        if(o.age)body+=stat(zh()?'已运行时长':'Uptime',o.age)
        if(o.via)body+=stat(zh()?'接入方式':'Source',o.via)
      }
    }
  }

  $('article').innerHTML=(hero||'<h2>'+esc(title)+'</h2>')+body
  if(!$('#dialog').open)$('#dialog').showModal()

  // Post-open hooks
  if(key==='share'){
    const renderPreview=async()=>{
      const url=await buildShareCardDataUrl($('#shareAnon').checked)
      if(url)$('#shareImg').src=url
    }
    $('#shareAnon').onchange=renderPreview
    $('#downloadShareBtn').onclick=async()=>{
      const url=await buildShareCardDataUrl($('#shareAnon').checked)
      const a=document.createElement('a')
      a.href=url; a.download='agent-office-card.png'; a.click()
    }
    renderPreview()
  }else if(key==='cooConfig'){
    $('#fillPresetBtn').onclick=()=>{
      const pk=$('#cooPresetSel').value
      $('#cooPromptBox').value=(DEFAULT_PROMPTS_LOCAL[pk]||DEFAULT_PROMPTS_LOCAL.coo).prompt
    }
    $('#cooForm').onsubmit=async ev=>{
      ev.preventDefault()
      const fd=new FormData(ev.target)
      const patch={
        ai_coo:{
          provider:fd.get('provider'),
          preset:fd.get('preset'),
          base_url:String(fd.get('base_url')||'').trim(),
          model:String(fd.get('model')||'').trim(),
          api_key:String(fd.get('api_key')||'').trim(),
          custom_prompt:String(fd.get('custom_prompt')||'').trim(),
          auto_interval_min:Number(fd.get('auto_interval_min')||0),
        },
      }
      officeConfig.ai_coo={...officeConfig.ai_coo,...patch.ai_coo,has_api_key:!!patch.ai_coo.api_key}
      if(!demoMode){
        try{
          const r=await fetch('/api/config',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(patch)})
          const j=await r.json()
          if(j.config)officeConfig=j.config
        }catch(e){}
      }
      $('#dialog').close()
      pollAdvice(true)
    }
  }else if(key==='vramLab'){
    const updateLab=()=>{
      const mid=$('#labModel').value, q=$('#labQuant').value, ck=Number($('#labCtx').value), sl=Number($('#labSlots').value), kv=$('#labKv').value
      $('#labCtxLbl').textContent=ck+'K'; $('#labSlotsLbl').textContent=String(sl)
      const r=simulatePhysicsLocal(mid,q,ck,sl,kv,cap.gpuAvail,m.chip,m.gpu_name)
      const vTxt=r.verdict==='fits'?(zh()?'✅ 放得下！运行宽裕':'✅ Fits Comfortably'):r.verdict==='tight'?(zh()?'⚠️ 勉强塞下，接近红线':'⚠️ Tight Fit — Near Limit'):(zh()?'🔴 显存不足，继续加载将爆内存/卡死！':'🔴 OOM Risk — Exceeds Safe VRAM!')
      $('#labOut').innerHTML='<div class="lab-result '+r.verdict+'">'+
        '<strong>'+vTxt+'</strong>'+
        '<div class="lab-kpi-row">'+
          '<div class="lab-kpi"><small>'+(zh()?'预计总占显存':'Total VRAM')+'</small><b>'+r.tot+' GiB</b></div>'+
          '<div class="lab-kpi"><small>'+(zh()?'预估吐字速度':'Est. Decode')+'</small><b>~'+r.tps+' tok/s</b></div>'+
          '<div class="lab-kpi"><small>'+(zh()?'装完剩余安全显存':'Headroom Left')+'</small><b>'+r.after+' GiB</b></div>'+
        '</div>'+
        '<p class="muted" style="margin-top:8px">'+(zh()
          ?('拆解：权重 '+r.wGb+'G + KV Cache '+r.kvGb+'G ('+ck+'K×'+sl+'并发) + 运行缓冲 '+r.ovGb+'G · 按芯片带宽 ~'+r.bw+' GB/s 估算')
          :('Breakdown: Weights '+r.wGb+'G + KV Cache '+r.kvGb+'G ('+ck+'K×'+sl+' slots) + Overhead '+r.ovGb+'G · ~'+r.bw+' GB/s bandwidth'))+'</p>'+
      '</div>'
    }
    ['labModel','labQuant','labCtx','labSlots','labKv'].forEach(id=>{const el=$('#'+id);if(el)el.oninput=updateLab})
    updateLab()
  }else if(key==='cmdk'){
    const buildActions=()=>{
      const acts=[
        {lbl:zh()?'🧮 打开显存与速度物理沙盘 (VRAM Lab)':'🧮 Open VRAM & tok/s Physics Lab',sub:'Physics',run:()=>detail('vramLab')},
        {lbl:zh()?'🧯 打开内存防爆管家与黄金配比表':'🧯 Open Memory Guard & Golden Matrix',sub:'Memory',run:()=>detail('memoryGuard')},
        {lbl:zh()?'⚙️ 配置 AI COO 管家（API 与提示词）':'⚙️ Configure AI COO (API & Prompt)',sub:'AI COO',run:()=>detail('cooConfig')},
        {lbl:zh()?'📷 导出 2x 隐私脱敏分享卡片':'📷 Export 2x Privacy-Safe Share Card',sub:'PNG',run:()=>detail('share')},
        {lbl:zh()?'🔊 切换机械键盘环境声效':'🔊 Toggle Mechanical Keyboard Sound',sub:'Audio',run:()=>{$('#soundToggle').click();$('#dialog').close()}},
        {lbl:zh()?'🔒 切换隐私脱敏模式':'🔒 Toggle Privacy Safe Names',sub:'Privacy',run:()=>{$('#privacyToggle').click();$('#dialog').close()}},
      ]
      ;(data?.staff||[]).forEach(o=>{
        acts.push({lbl:'👤 '+displayName(o)+' · '+stateText(o),sub:kindLabel(o.kind),run:()=>detail('seat:'+o.id)})
      })
      return acts
    }
    const acts=buildActions()
    const renderCmdList=q=>{
      const low=q.trim().toLowerCase()
      const hits=acts.filter(a=>!low||a.lbl.toLowerCase().includes(low)||a.sub.toLowerCase().includes(low)).slice(0,10)
      $('#cmdkList').innerHTML=hits.map((a,i)=>'<button type="button" class="cmdk-item" data-cmdi="'+i+'"><span>'+esc(a.lbl)+'</span><small>'+esc(a.sub)+'</small></button>').join('')
      $('#cmdkList').querySelectorAll('[data-cmdi]').forEach((btn,idx)=>{btn.onclick=()=>hits[idx].run()})
    }
    renderCmdList('')
    $('#cmdkInput').focus()
    $('#cmdkInput').oninput=e=>renderCmdList(e.target.value)
  }else if(key==='memoryGuard'){
    const uBtn=$('#unloadHogBtn')
    if(uBtn){
      uBtn.onclick=async()=>{
        if(!confirm(zh()?('确认卸载 '+uBtn.dataset.mid+' 释放显存？'):('Unload '+uBtn.dataset.mid+' to free VRAM?')))return
        uBtn.disabled=true
        const r=await fetch('/api/action/unload',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({engine:uBtn.dataset.eng,model_id:uBtn.dataset.mid})})
        const j=await r.json()
        uBtn.textContent=j.ok?(zh()?'✓ 已释放':'✓ Unloaded'):('✗ '+(j.message||j.error))
        if(j.ok)setTimeout(()=>{$('#dialog').close();poll()},700)
      }
    }
  }else if(key==='connect'){
    $('#testWaitBtn').onclick=async()=>{
      if(demoMode){
        window.AGENT_OFFICE_DEMO.triggerApproval(window.currentLang)
        $('#dialog').close();poll()
      }else{
        await fetch('/api/hook/claude',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({hook_event_name:'Notification',notification_type:'permission_prompt',session_id:'demo',cwd:'/workspace/app',message:'Approve Bash command'})})
        $('#dialog').close();poll()
      }
    }
    $('#testCheckinBtn').onclick=async()=>{
      if(demoMode){
        window.AGENT_OFFICE_DEMO.addTempAgent(zh()?'调研专员 (Webhook)':'Research Bot',zh()?'正在分析 20 篇论文 · 实时打卡':'Analyzing 20 papers · Webhook')
        $('#dialog').close()
        poll()
      }else{
        await fetch('/api/report',{
          method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({id:'demo-webhook',title:zh()?'打卡测试员':'Test Agent',state:'busy',task:zh()?'通过 /api/report 实时上线':'Live check-in via /api/report'}),
        })
        $('#dialog').close()
        poll()
      }
    }
  }
}

async function detectMode(){
  if(demoMode)return
  try{
    const r=await fetch('/health',{cache:'no-store',signal:AbortSignal.timeout(1500)})
    if(!r.ok)throw new Error('no backend')
    const h=await r.json()
    if(h.demo)demoMode=true
    else{
      const cr=await fetch('/api/config',{cache:'no-store'})
      if(cr.ok)officeConfig=await cr.json()
    }
  }catch(e){
    demoMode=true
  }
}

async function pollHistory(){
  if(demoMode)return
  try{
    const r=await fetch('/api/history?hours=24',{cache:'no-store',signal:AbortSignal.timeout(2500)})
    if(r.ok){
      dbHistory=await r.json()
      if(data)updateSidebar(calcCapacity(data))
    }
  }catch(e){}
}

async function poll(){
  if(inflight)return
  inflight=true
  try{
    if(demoMode){
      data=window.AGENT_OFFICE_DEMO.nextSnapshot(window.currentLang)
      activity(data)
      render()
      $('#refresh').classList.remove('working')
      return
    }
    const r=await fetch('/api/snapshot',{cache:'no-store',signal:AbortSignal.timeout(3500),headers:manual?{'X-Office':'refresh'}:{}})
    const j=await r.json()
    manual=false
    bad=false
    if(j.data){
      const changed=j.data.received!==data?.received
      if(changed){data=j.data;activity(data);render()}
    }
    $('#notice').textContent=j.error||''
    $('#notice').hidden=!j.error
    $('#refresh').classList.remove('working')
  }catch(e){
    if(!data){demoMode=true;poll()}
    else{bad=true;$('#notice').textContent=zh()?'本地后端连接中断，正在重连…':'Local backend disconnected, reconnecting…';$('#notice').hidden=false;render()}
  }finally{inflight=false}
}

$('#preset').onchange=()=>{if(data)draw()}

document.addEventListener('click',e=>{
  const b=e.target.closest('button,[data-seat],[data-desk-id],[data-open],[data-preset]')
  if(!b){if(e.target===$('#dialog'))$('#dialog').close();return}
  if(b.dataset.preset){
    document.querySelectorAll('#demoPresets button').forEach(x=>x.classList.toggle('on',x===b))
    window.AGENT_OFFICE_DEMO.setPreset(b.dataset.preset)
    history5=[];events=[];advData=null;poll()
  }else if(b.dataset.employee)detail('seat:'+b.dataset.employee)
  else if(b.dataset.seat)detail('seat:'+b.dataset.seat)
  else if(b.dataset.deskId)detail('seat:'+b.dataset.deskId)
  else if(b.dataset.open)detail(b.dataset.open)
  else if(b.dataset.filter){filter=b.dataset.filter;draw()}
  else if(b.dataset.mode){mode=b.dataset.mode;draw()}
  else if(b.id==='langBtn'){
    window.currentLang=zh()?'en':'zh'
    localStorage.setItem('ao_lang',window.currentLang)
    applyI18n();advData=null;poll();pollAdvice(true)
  }else if(b.id==='privacyToggle'){
    privacyMode=!privacyMode
    b.setAttribute('aria-pressed',String(privacyMode))
    draw()
  }else if(b.id==='labBtn')detail('vramLab')
  else if(b.id==='cmdKBtn')detail('cmdk')
  else if(b.id==='soundToggle'){
    const on=window.AGENT_OFFICE_SOUND?window.AGENT_OFFICE_SOUND.toggle():false
    b.setAttribute('aria-pressed',String(on))
    b.innerHTML=(on?'🔊 ':'🔇 ')+'<span>'+esc(T(on?'soundOn':'soundOff'))+'</span>'
  }else if(b.id==='shareBtn')detail('share')
  else if(b.id==='connectBtn')detail('connect')
  else if(b.id==='cooConfigBtn')detail('cooConfig')
  else if(b.id==='approvalBtn'){window.AGENT_OFFICE_DEMO.triggerApproval(window.currentLang);poll()}
  else if(b.id==='burstBtn'){window.AGENT_OFFICE_DEMO.triggerBurst();poll()}
  else if(b.id==='records'||b.id==='guide'||b.id==='help'||b.id==='process')detail(b.id)
  else if(b.id==='explain')detail('capacity')
  else if(b.id==='refresh'){manual=true;b.classList.add('working');poll()}
  else if(b.id==='cooRefresh')pollAdvice(true)
  else if(b.id==='quickDemoBtn'){demoMode=true;events=[];advData=null;poll()}
  else if(b.id==='quickSummonBtn'){
    fetch('/api/report',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:'welcome-agent',title:zh()?'测试员工':'Hello Agent',state:'busy',task:zh()?'通过 Webhook 实时打卡上线':'Live check-in via POST /api/report'})}).then(()=>poll())
  }else if(b.dataset.copy){
    navigator.clipboard?.writeText(b.dataset.copy)
    const old=b.textContent; b.textContent=zh()?'✓ 已复制':'✓ Copied'; setTimeout(()=>b.textContent=old,1400)
  }else if(b.classList.contains('close'))$('#dialog').close()
})

document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){
    e.preventDefault()
    if($('#dialog').open&&focusKey==='cmdk')$('#dialog').close()
    else detail('cmdk')
  }
})

;(async()=>{
  applyI18n()
  await detectMode()
  if(demoMode&&params.get('preset')){
    window.AGENT_OFFICE_DEMO.setPreset(params.get('preset'))
    document.querySelectorAll('#demoPresets button').forEach(x=>x.classList.toggle('on',x.dataset.preset===params.get('preset')))
  }
  await poll()
  if(!demoMode){
    pollHistory()
    setTimeout(()=>pollAdvice(false),1200)
    setInterval(pollHistory,30000)
  }
  setInterval(poll,2200)
})()
