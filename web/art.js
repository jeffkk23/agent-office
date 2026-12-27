// Agent Office — Modern Architectural Open-Plan Studio Engine (Zero Dependencies)
// Features: 3-Zone Fun Lounge (Cafe / Living+Cat / Study) + Compact Model Strip + 16-Desk Agent Floor
// Bilingual (EN / ZH) + Dynamic Empty Capacity Desks for ANY RAM/VRAM tier (16GB -> 512GB)

const svg=(box,body)=>'<svg aria-hidden="true" viewBox="'+box+'" xmlns="http://www.w3.org/2000/svg">'+body+'</svg>'
const rect=(x,y,w,h,c,r=2,ex='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"'+ex+'/>'
const oval=(x,y,rx,ry,c,ex='')=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+c+'"'+ex+'/>'
const circle=(x,y,r,c,ex='')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"'+ex+'/>'
const path=(d,c,s='none',w=2,ex='')=>'<path d="'+d+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"'+ex+'/>'
const line=(d,c,w=2,ex='')=>path(d,'none',c,w,ex)
const g=(t,s,cl='')=>'<g'+(t?' transform="'+t+'"':'')+(cl?' class="'+cl+'"':'')+'>'+s+'</g>'
const at=(x,y,body,z=1,cl='')=>g('translate('+x+' '+y+')'+(z!==1?' scale('+z+')':''),body,cl)
const textAt=(x,y,t,size=13,color='#0f172a',weight=700,anchor='middle')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-size="'+size+'" font-weight="'+weight+'" fill="'+color+'">'+t+'</text>'

const STYLE_PALETTE=[
  {hair:'short', hairC:'#1e293b',skin:'#f4d3bc',top:'#1e3a5f',pants:'#0f172a',glasses:true, headset:false},
  {hair:'bun',   hairC:'#2c2420',skin:'#f7dcc8',top:'#1e565e',pants:'#1e293b',glasses:true, headset:false},
  {hair:'side',  hairC:'#292524',skin:'#ecc4a8',top:'#334e68',pants:'#1e293b',glasses:false,headset:true},
  {hair:'bob',   hairC:'#3b2f2f',skin:'#f6d8c3',top:'#3f6285',pants:'#1e293b',glasses:false,headset:false},
  {hair:'buzz',  hairC:'#27272a',skin:'#e9bfa2',top:'#475569',pants:'#0f172a',glasses:false,headset:true},
  {hair:'slick', hairC:'#1e293b',skin:'#f1cdb3',top:'#186a52',pants:'#1e293b',glasses:false,headset:true},
  {hair:'pony',  hairC:'#2f221d',skin:'#f7dac6',top:'#c68b59',pants:'#334155',glasses:false,headset:false},
  {hair:'wave',  hairC:'#1f2421',skin:'#efd0b9',top:'#3f5161',pants:'#1e293b',glasses:true, headset:false},
  {hair:'curly', hairC:'#4a3324',skin:'#f3d4be',top:'#456d96',pants:'#1e293b',glasses:false,headset:true},
  {hair:'beret', hairC:'#3a2820',skin:'#f6d7c1',top:'#b2533e',pants:'#263038',glasses:false,headset:false},
  {hair:'short', hairC:'#2e241f',skin:'#f6d9c5',top:'#4c7a5c',pants:'#1e293b',glasses:true, headset:false},
  {hair:'bob',   hairC:'#3d2c24',skin:'#f5d5bf',top:'#9c5d49',pants:'#1e293b',glasses:false,headset:false},
]

const staffIndexMap=new Map()
function assignAnimals(staff){
  const active=new Set(staff.map(o=>o.id))
  for(const k of staffIndexMap.keys())if(!active.has(k))staffIndexMap.delete(k)
  let nextIdx=0
  for(const o of staff){
    if(!staffIndexMap.has(o.id)){
      while([...staffIndexMap.values()].includes(nextIdx))nextIdx++
      staffIndexMap.set(o.id,nextIdx++)
    }
  }
}
const animalIndex=id=>staffIndexMap.get(id)??0
function profileOf(o){
  const id=typeof o==='string'?o:o.id
  const idx=animalIndex(id)
  const role=typeof o==='object'&&o.kind==='model'?'model':typeof o==='object'&&o.kind==='art'?'art':'bot'
  if(role==='art')return {...STYLE_PALETTE[9],role:'art'}
  const base=STYLE_PALETTE[idx%STYLE_PALETTE.length]
  return {...base,role,top:role==='model'?(['#1e3a5f','#1e565e','#334e68','#3f6285','#475569'][idx%5]):base.top}
}

const INK_STROKE=' stroke="#0f172a" stroke-opacity="0.22" stroke-width="0.9"'

function humanHead(p,sleep,away){
  let back='',front=''
  if(p.hair==='pony')back+=oval(10,-57,5.5,9,p.hairC)+circle(8,-61,2.6,'#cbd5e1')
  if(p.hair==='bun')back+=circle(0,-66,6,p.hairC)+rect(-4,-62,8,2,'#cbd5e1',1)
  if(p.hair==='bob')back+=rect(-12.5,-59,25,18,p.hairC,8)
  if(p.hair==='wave')back+=path('M-13 -56Q-15 -43 -10 -39H10Q15 -43 13 -56Z',p.hairC)
  if(p.hair==='curly')back+=circle(-10,-57,6,p.hairC)+circle(10,-57,6,p.hairC)+circle(-9,-49,5,p.hairC)+circle(9,-49,5,p.hairC)

  let h=back+rect(-3.5,-44,7,7,'#dfb396',2)+oval(0,-54,10.5,11.5,p.skin,INK_STROKE)
  if(away){
    h+=oval(0,-55,11,11.8,p.hairC)
    if(p.hair==='beret')h+=oval(-1,-64,13,5.5,'#9e3c2c')
    return h
  }

  if(p.hair==='short')front+=path('M-11 -56Q-9 -67 0 -66.5Q10 -67 11 -56Q5 -60 -2 -59Q-7 -58 -11 -56Z',p.hairC)
  else if(p.hair==='side')front+=path('M-11 -55Q-10 -67 1 -66.5Q11 -66 11 -55Q4 -60 -5 -56Q-9 -54 -11 -55Z',p.hairC)
  else if(p.hair==='slick')front+=path('M-10.5 -56Q-10 -68 2 -67Q11 -66 10.5 -56Q5 -62 0 -62Q-6 -62 -10.5 -56Z',p.hairC)
  else if(p.hair==='buzz')front+=path('M-10 -57Q-8 -66 0 -66Q8 -66 10 -57Q0 -61 -10 -57Z',p.hairC)
  else if(p.hair==='pony'||p.hair==='bun')front+=path('M-10.8 -55Q-9 -66.5 0 -66.5Q9 -66.5 10.8 -55Q4 -60 0 -59Q-4 -60 -10.8 -55Z',p.hairC)
  else if(p.hair==='bob'||p.hair==='wave')front+=path('M-11.5 -54Q-10 -66.5 0 -66.5Q10 -66.5 11.5 -54Q5 -60 -2 -58Q-7 -57 -11.5 -54Z',p.hairC)
  else if(p.hair==='curly')front+=circle(-6,-63,5.2,p.hairC)+circle(0,-64.5,5.5,p.hairC)+circle(6,-63,5.2,p.hairC)
  else if(p.hair==='beret')front+=path('M-11 -55Q-9 -65 0 -65Q9 -65 11 -55Q4 -59 -4 -58Z',p.hairC)+g('rotate(-8 0 -64)',oval(-1,-64,13,5,'#9e3c2c')+line('M0 -69v-2','#7a2c1e',1.6))

  if(sleep)h+=line('M-6 -53q2 2 4 0M2 -53q2 2 4 0','#1e293b',1.5)
  else h+=g('',circle(-4.2,-53.5,1.55,'#0f172a')+circle(4.2,-53.5,1.55,'#0f172a'),'blink')
  h+=line('M-2.2 -48q2.2 1.8 4.4 0','#9c5d4b',1.3)

  if(p.glasses){
    front+=rect(-8.4,-56.5,7.2,5.4,'none',2,' stroke="#1e293b" stroke-width="1.35"')+
           rect(1.2,-56.5,7.2,5.4,'none',2,' stroke="#1e293b" stroke-width="1.35"')+
           line('M-1.2 -54h2.4','#1e293b',1.2)
  }
  if(p.headset){
    front+=path('M-11.2 -55A11.5 12 0 0 1 11.2 -55','none','#1e293b',2)+
           rect(-13.2,-57,3.4,7.2,'#1e293b',1.5)+rect(9.8,-57,3.4,7.2,'#1e293b',1.5)
  }
  return h+front
}

function humanBody(oOrId,pose,away=false,compactSeat=false){
  const p=profileOf(oOrId)
  const walk=pose==='go'||pose==='run', work=pose==='work', loading=pose==='loading'
  const sip=pose==='coffee', read=pose==='read', chat=pose==='chat', sofa=pose==='sofa'
  const seated=work||loading||pose==='desk'||pose==='waiting'
  let s=''

  if(!seated){
    for(const d of [-1,1]){
      let leg=rect(-3.3,0,6.6,18,p.pants,3)+rect(-3.5,16,8.2,4,'#0f172a',2)
      if(sofa)leg=g('rotate('+(-d*22)+')',leg)
      s+=at(d*4.3,-20,g('',leg,d<0?'legA':'legB'))
    }
  }else{
    s+=rect(-7,-8,5.2,7,p.pants,2)+rect(1.8,-8,5.2,7,p.pants,2)
  }

  let upper=rect(-10.5,-42,21,23,p.top,6.5,INK_STROKE)
  upper+=path('M-4.5 -42L0 -37L4.5 -42','#ffffffdd')
  if(p.role==='art')upper+=rect(-7.5,-35,15,15,'#faf3e8dd',3)
  if(p.role==='model')upper+=rect(-8,-24,16,2.2,'#ffffff45',1)
  if(p.role==='bot'||p.role==='task')upper+=rect(3.5,-34,4,5.5,'#ffffffe6',1)
  upper+=g('',humanHead(p,false,away),'head')

  for(const d of [-1,1]){
    let arm=rect(-2.9,0,5.8,16.5,p.top,3,INK_STROKE)+circle(0,17.5,2.8,p.skin)
    let r=seated?d*28:read||sofa?d*36:sip&&d===1?56:chat&&d===1?-126:walk?0:-d*6
    upper+=at(d*11.2,-39,g('rotate('+r+')',g('',arm,d<0?'armA':'armB')))
  }

  if(sip){
    upper+=g('',at(12,-27,rect(-3.5,-5,7,8,'#ffffff',2,' stroke="#94a3b8" stroke-width="1.2"')+rect(-2.5,-4,5,1.8,'#7c4a2d',1)+g('',line('M-1 -7q-2 -3 0 -6M1.5 -7q-2 -3 0 -6','#64748b',1.2),'steam')),'sip')
  }
  if(read||sofa){
    upper+=path('M-9 -27Q-4 -29 0 -25Q4 -29 9 -27V-18Q4 -20 0 -17Q-4 -20 -9 -18Z','#ffffff','#64748b',1.4)+line('M0 -25v8','#94a3b8',1.1)
  }
  if(chat){
    upper+=at(17,-60,g('',rect(-10,-8,20,12,'#ffffff',6,' stroke="#94a3b8" stroke-width="1.3"')+circle(-3.5,-2,1.3,'#334155')+circle(0,-2,1.3,'#334155')+circle(3.5,-2,1.3,'#334155'),'speech'))
  }
  if(pose==='called'){
    upper+=at(16,-65,circle(0,0,8,'#ea580c')+textAt(0,4,'!',12,'#ffffff',800))
  }
  if(pose==='waiting'){
    const flagTxt=window.currentLang==='zh'?'等你审批':'APPROVE'
    const fw=window.currentLang==='zh'?54:56
    upper+=at(-2,-76,g('',line('M0 18v-14','#b91c1c',2)+rect(-fw/2,-15,fw,17,'#dc2626',5)+textAt(0,-3.5,flagTxt,9.5,'#ffffff',800),'waitFlag'))
  }
  if(loading){
    upper+=at(15,-62,circle(0,0,8,'#eff6ff',' stroke="#2563eb" stroke-width="1.6"')+g('',path('M-3.5 0a3.5 3.5 0 1 1 3.5 3.5','none','#2563eb',2),'spinner'))
  }
  if(pose==='run')s+=line('M-24 -36h10M-27 -29h9M-22 -22h6','#94a3b8',2.2)
  s+=g('',upper,'torso')
  const scale=seated?(compactSeat?0.70:0.84):0.86
  return g('scale('+scale+')',s)
}

function portraitSvg(o){
  const p=profileOf(o)
  return svg('-20 -73 40 44',rect(-20,-73,40,44,'transparent',0)+rect(-11,-41,22,16,p.top,6)+path('M-4 -41L0 -36L4 -41','#ffffffdd')+humanHead(p,false,false))
}

const AGENT_COLS=4,AGENT_ROWS=4,AGENT_CAP=16
function buildModelDesks(count){
  const rows=Math.max(6,Math.min(7,count))
  const topY=258, totalH=414, gap=8
  const h=Math.floor((totalH-gap*(rows-1))/rows)
  const list=[]
  for(let r=0;r<rows;r++){
    const x=26, y=topY+r*(h+gap), w=394
    list.push({x,y,w,h,seatX:x+29,seatY:y+h-7,zone:'model',compact:true,idx:r})
  }
  return list
}

const AGENT_DESKS=[]
for(let r=0;r<AGENT_ROWS;r++){
  for(let c=0;c<AGENT_COLS;c++){
    const x=458+c*160, y=260+r*103
    AGENT_DESKS.push({x,y,w:150,h:92,seatX:x+29,seatY:y+76,zone:'agent',compact:false,idx:r*AGENT_COLS+c})
  }
}

const LOUNGE_SPOTS=[
  {x:76,  y:124,pose:'coffee',room:'cafe'},
  {x:220, y:124,pose:'chat',  room:'cafe'},
  {x:148, y:174,pose:'coffee',room:'cafe'},
  {x:284, y:174,pose:'chat',  room:'cafe'},
  {x:402, y:124,pose:'sofa',  room:'living'},
  {x:562, y:124,pose:'read',  room:'living'},
  {x:722, y:124,pose:'sofa',  room:'living'},
  {x:482, y:174,pose:'chat',  room:'living'},
  {x:642, y:174,pose:'coffee',room:'living'},
  {x:372, y:174,pose:'read',  room:'living'},
  {x:866, y:124,pose:'read',  room:'study'},
  {x:1012,y:124,pose:'read',  room:'study'},
  {x:938, y:174,pose:'read',  room:'study'},
  {x:1062,y:174,pose:'coffee',room:'study'},
]

function miniPlant(x,y,s=1){
  return at(x,y,rect(-6,-4,12,11,'#cbd5e1',3)+rect(-7,-5,14,3,'#e2e8f0',2)+
    path('M0 -5Q-10 -13 -7 -21Q-1 -17 0 -5','#4d8b6f')+
    path('M0 -5Q10 -12 8 -19Q2 -16 0 -5','#2e6e54')+
    path('M0 -6Q-2 -20 1 -25Q5 -18 0 -6','#68a684'),s)
}

function windowSky(){
  const hr=new Date().getHours()
  const night=hr<6||hr>=19, dusk=hr>=16&&!night
  let s=rect(368,36,390,34,'#cbd5e1',7)+rect(371,38,384,30,night?'url(#skyNight)':dusk?'url(#skyDusk)':'url(#skyDay)',5)
  if(night){
    s+=circle(728,50,6,'#fef3c7')+circle(731,47.5,5.5,'#1e293b')
    for(let i=0;i<11;i++)s+=circle(386+i*32,44+(i*11)%12,1,'#fef9c3')
  }else{
    s+=circle(726,50,6,dusk?'#fdba74':'#fde047')
    s+=oval(445,50,18,3.8,'rgba(255,255,255,.72)')+oval(612,54,14,3.2,'rgba(255,255,255,.6)')
  }
  for(let i=0;i<13;i++){
    const bh=8+(i*9)%12
    s+=rect(376+i*29,68-bh,23,bh,night?'#0f172a':'rgba(100,116,139,.24)',1)
  }
  for(const mx of [499,627])s+=rect(mx,38,2.5,30,'#f6f3ec',0)
  return s
}

function studioCat(x,y,awake=false){
  const eyes=awake
    ?circle(-10.5,-3.2,1.8,'#451a03')+circle(-6.5,-3.2,1.8,'#451a03')+circle(-10.8,-3.6,0.55,'#ffffff')+circle(-6.8,-3.6,0.55,'#ffffff')
    :line('M-12 -3q1.5 1.8 3 0M-8 -3q1.5 1.8 3 0','#451a03',1.1)
  const mood=awake
    ?g('',circle(16,-13,7,'#ffedd5',' stroke="#ea580c" stroke-width="1.1"')+textAt(16,-9.5,'!',11,'#ea580c',800),'catAlert')
    :textAt(14,-11,'z',9,'#64748b',700)
  return at(x,y,
    oval(0,3,22,8,awake?'#ffedd5':'#dbe6de',' stroke="'+(awake?'#fdba74':'#b8cbbe')+'" stroke-width="1"')+
    g('',path('M11 1q13 1 10 -8q-2 -3 -5 -2','none','#d97706',3.5),awake?'tail tail-fast':'tail')+
    oval(2,-1,13,7,'#f59e0b')+
    circle(-9,-3,6.5,'#fbbf24')+
    path('M-14 -7L-13 -13L-9 -8M-7 -8L-5 -13L-4 -7','#d97706')+
    eyes+mood
  )
}

function studioBackdrop(L){
  let s='<defs>'+
    '<linearGradient id="skyDay" x2="0" y2="1"><stop stop-color="#bae6fd"/><stop offset="1" stop-color="#e2f2ee"/></linearGradient>'+
    '<linearGradient id="skyDusk" x2="0" y2="1"><stop stop-color="#c4b5fd"/><stop offset="1" stop-color="#fed7aa"/></linearGradient>'+
    '<linearGradient id="skyNight" x2="0" y2="1"><stop stop-color="#0f172a"/><stop offset="1" stop-color="#334155"/></linearGradient>'+
    '<filter id="cardShadow" x="-4%" y="-6%" width="108%" height="118%"><feDropShadow dx="0" dy="1.5" stdDeviation="1.5" flood-color="#0f172a" flood-opacity="0.06"/></filter>'+
    '</defs>'

  s+=rect(0,0,1120,700,'#edf1f4',0)

  // 1) Cafe
  s+=rect(14,12,312,186,'#f2f7f3',14,' stroke="#c9dbd0" stroke-width="1.5"')
  s+=circle(30,26,4.2,'#0d7a55')+textAt(40,30,L.cafe,12.5,'#143c32',800,'start')
  s+=rect(28,39,176,34,'#e3eee7',7,' stroke="#c2d6ca" stroke-width="1.2"')
  s+=rect(38,44,32,23,'#1e293b',4)+rect(43,48,13,4.5,'#34d399',2)+rect(58,56,7,9,'#ffffff',1.5)
  s+=g('',line('M61 52q-2 -3 0 -5M64 52q-2 -3 0 -5','#64748b',1.2),'steam')
  s+=rect(80,46,48,20,'#ffffff',4,' stroke="#cbd5e1" stroke-width="1"')+circle(152,55,7.5,'#ffffff',' stroke="#cbd5e1" stroke-width="1.4"')+circle(152,55,4,'#78482a')
  s+=rect(214,34,42,46,'#ffffff',6,' stroke="#b8c9bf" stroke-width="1.4"')+line('M215 53h40','#cbd5e1',1.2)+rect(220,41,3,7,'#94a3b8',1)+rect(220,59,3,11,'#94a3b8',1)
  s+=rect(236,39,11,10,'#fde68a',1.5)+rect(238,59,9,8,'#fca5a5',1.5)
  s+=miniPlant(284,72,.82)
  s+=line('M124 198h64','#f2f7f3',3)

  // 2) Living Lounge
  s+=rect(336,12,454,186,'#f9f5ed',14,' stroke="#dcd3c2" stroke-width="1.5"')
  s+=circle(352,26,4.2,'#d97706')+textAt(362,30,L.lounge,12.5,'#452c16',800,'start')
  s+='<text id="lounge-sub" x="776" y="30" text-anchor="end" font-size="11.5" font-weight="600" fill="#786958">'+esc(L.loungeSub)+'</text>'
  s+=windowSky()
  s+=rect(390,82,346,72,'#efe8da',16,' stroke="#e2d7c3" stroke-width="1" stroke-dasharray="5 4"')
  s+=rect(368,78,124,25,'#dce6df',8,' stroke="#bfd0c4" stroke-width="1.2"')+rect(634,78,124,25,'#dce6df',8,' stroke="#bfd0c4" stroke-width="1.2"')
  s+=rect(520,82,86,20,'#e5d6be',5,' stroke="#cfbca0" stroke-width="1.1"')
  s+='<g id="studio-cat-slot">'+studioCat(563,144,false)+'</g>'
  s+=miniPlant(352,74,.78)+miniPlant(774,74,.78)
  s+=line('M524 198h78','#f9f5ed',3)

  // 3) Quiet Study
  s+=rect(800,12,306,186,'#f4f4f8',14,' stroke="#cbd0de" stroke-width="1.5"')
  s+=circle(816,26,4.2,'#4f46e5')+textAt(826,30,L.study,12.5,'#262b47',800,'start')
  s+=line('M800 54v110','#a5b4fc',2.5,' stroke-dasharray="10 6"')
  s+=rect(818,38,214,34,'#e8e2d8',7,' stroke="#cfc6b8" stroke-width="1.2"')
  const bk=['#4d8b6f','#c07a4b','#4b6e8c','#a68449','#6366f1','#64748b']
  for(let i=0;i<15;i++)s+=rect(828+i*13.2,44+(i%3)*2,9.2,21-(i%3)*2,bk[i%bk.length],2)
  s+=circle(1068,58,18,'#fef08a',' fill-opacity="0.35"')+line('M1068 58v24','#64748b',2)+path('M1057 58L1062 46H1074L1079 58Z','#d97706')
  s+=line('M914 198h64','#f4f4f8',3)

  // Bottom-Left: AI Model Zone
  s+=rect(14,214,418,472,'#e7eef3',14,' class="zone-model-frame" stroke="#c2d0dc" stroke-width="1.5"')
  s+=circle(32,239,5,'#1e3a5f')+textAt(44,244,L.modelZone,14.5,'#0f172a',800,'start')
  s+='<text id="zone-model-meta" x="418" y="244" text-anchor="end" font-size="12" font-weight="700" fill="#0d7a55"></text>'

  // Bottom-Right: AI Agent Zone
  s+=rect(444,214,662,472,'#eaf0ec',14,' class="zone-agent-frame" stroke="#c2d1c8" stroke-width="1.5"')
  s+=circle(462,239,5,'#0d7a55')+textAt(474,244,L.agentZone,14.5,'#0f172a',800,'start')
  s+='<text id="zone-agent-meta" x="1090" y="244" text-anchor="end" font-size="12.5" font-weight="700" fill="#0d7a55"></text>'

  return s
}

function cleanModelDetail(detail){
  const s=String(detail||'').trim()
  return s.length>30?s.slice(0,29)+'…':s
}

function renderModelDesk(d,o,meta,L){
  if(!o){
    if(meta&&meta.redline){
      return '<g class="empty-slot" data-open="memoryGuard" tabindex="0" role="button">'+
        rect(d.x,d.y,d.w,d.h,'#fef2f2',11,' stroke="#f87171" stroke-width="1.6" stroke-dasharray="5 4"')+
        textAt(d.x+d.w/2,d.y+d.h/2-4,esc(meta.redline),12,'#991b1b',800)+
        textAt(d.x+d.w/2,d.y+d.h/2+14,esc(meta.sub||L.nearRedline),11,'#b91c1c',600)+
        '</g>'
    }
    if(meta&&meta.gpuHot){
      return '<g class="empty-slot" data-open="capacity" tabindex="0" role="button">'+
        '<title>'+esc(L.emptyModelTip)+'</title>'+
        rect(d.x,d.y,d.w,d.h,'#fff7ed',11,' class="slot-frame" stroke="#ea580c" stroke-width="1.7" stroke-dasharray="6 4"')+
        circle(d.x+28,d.y+d.h/2,12,'#ffedd5')+textAt(d.x+28,d.y+d.h/2+4,'!',13,'#c2410c',800)+
        textAt(d.x+50,d.y+d.h/2-4,esc(meta.label),12,'#9a3412',800,'start')+
        textAt(d.x+50,d.y+d.h/2+14,esc(meta.sub),10.8,'#b45309',600,'start')+
        '</g>'
    }
    if(meta&&meta.available){
      return '<g class="empty-slot" data-open="capacity" tabindex="0" role="button">'+
        '<title>'+esc(L.emptyModelTip)+'</title>'+
        rect(d.x,d.y,d.w,d.h,'#f2fbf7',11,' class="slot-frame" stroke="#4da382" stroke-width="1.8" stroke-dasharray="7 5"')+
        circle(d.x+28,d.y+d.h/2,12,'#d9f4e7')+line('M'+(d.x+23)+' '+(d.y+d.h/2)+'h10M'+(d.x+28)+' '+(d.y+d.h/2-5)+'v10','#0d7a55',2.2)+
        textAt(d.x+50,d.y+d.h/2-4,esc(meta.label),12.5,'#0b6344',800,'start')+
        textAt(d.x+50,d.y+d.h/2+14,esc(meta.sub),11,'#3f6e5c',600,'start')+
        '</g>'
    }
    return ''
  }

  const busy=o.state==='busy', load=o.state==='loading'
  const stCls=busy?' is-busy':load?' is-load':''
  const disp=displayName(o)
  const title=disp.length>14?disp.slice(0,13)+'…':disp
  const modelName=cleanModelDetail(displayDetail(o))
  const gbTxt=o.gb!=null&&o.gb>0?(o.gb>=1?Math.round(o.gb)+'G':o.gb+'G'):''
  const stTxt=stateText(o)
  const pillBg=busy?'#ea580c':load?'#2563eb':'#e5f7ef'
  const pillFg=busy||load?'#ffffff':'#0b6b49'
  const pillW=Math.max(54,Math.min(92,stTxt.length*9+18))

  const slots=o.slots||0
  let slotHtml=''
  if(slots){
    for(let k=0;k<Math.min(slots,5);k++){
      const fill=busy?'#ea580c':load?'#2563eb':'#10b981'
      slotHtml+=rect(d.x+224+k*9.5,d.y+16,6.8,6.8,fill,2)
    }
  }

  const actBar=busy||load?
    '<g class="screen-live">'+
      rect(d.x+d.w-pillW-10,d.y+d.h-15,pillW,5.5,busy?'#fed7aa':'#bfdbfe',3)+
      rect(d.x+d.w-pillW-10,d.y+d.h-15,Math.round(pillW*0.65),5.5,busy?'#ea580c':'#2563eb',3,' class="code-bar"')+
    '</g>':''

  return '<g class="desk-unit'+stCls+'" data-desk-id="'+esc(o.id)+'" filter="url(#cardShadow)">'+
    rect(d.x,d.y,d.w,d.h,'#ffffff',11,' class="desk-halo" stroke="#c5d2dc" stroke-width="1.5"')+
    (busy||load?rect(d.x+2,d.y+8,4,d.h-16,busy?'#ea580c':'#2563eb',2):'')+
    (busy||load?rect(d.x+2,d.y+2,d.w-4,d.h-4,'none',9,' class="desk-pulse" stroke="'+(busy?'#fb923c':'#60a5fa')+'" stroke-width="1.5"'):'')+
    circle(d.seatX,d.y+d.h/2,14,'#eef3f6',' stroke="#d5dfe6" stroke-width="1"')+
    textAt(d.x+56,d.y+24,esc(title),12.5,'#0f172a',800,'start')+
    (gbTxt?rect(d.x+172,d.y+11,44,18,'#e2ecf5',5,' stroke="#c2d6e8" stroke-width="1"')+textAt(d.x+194,d.y+24,gbTxt,11,'#1e3a5f',800):'')+
    slotHtml+
    textAt(d.x+56,d.y+46,esc(modelName),11,'#334155',600,'start')+
    rect(d.x+d.w-pillW-10,d.y+12,pillW,21,pillBg,10.5)+
    textAt(d.x+d.w-pillW/2-10,d.y+26.5,esc(stTxt),10.5,pillFg,800)+
    actBar+
    '</g>'
}

function renderAgentDesk(d,o,meta,L){
  if(!o){
    if(meta&&meta.gpuHot){
      return '<g class="empty-slot" data-open="capacity" tabindex="0" role="button">'+
        '<title>'+esc(L.emptyAgentTip)+'</title>'+
        rect(d.x,d.y,d.w,d.h,'#f8fafc',12,' class="slot-frame" stroke="#cbd5e1" stroke-width="1.5" stroke-dasharray="6 4"')+
        textAt(d.x+d.w/2,d.y+38,esc(meta.summary),12.5,'#475569',800)+
        textAt(d.x+d.w/2,d.y+58,esc(meta.sub),10.5,'#64748b',600)+
        textAt(d.x+d.w/2,d.y+75,esc(L.openBudget),10,'#0d7a55',700)+
        '</g>'
    }
    if(meta&&meta.summary){
      return '<g class="empty-slot" data-open="capacity" tabindex="0" role="button">'+
        '<title>'+esc(L.emptyAgentTip)+'</title>'+
        rect(d.x,d.y,d.w,d.h,'#e8f8f0',12,' class="slot-frame" stroke="#169367" stroke-width="1.8" stroke-dasharray="7 4"')+
        textAt(d.x+d.w/2,d.y+45,esc(meta.summary),18.5,'#0b6b49',800)+
        textAt(d.x+d.w/2,d.y+66,esc(meta.sub),11,'#2c5f4c',700)+
        '</g>'
    }
    if(meta&&meta.available){
      return '<g class="empty-slot" data-open="capacity" tabindex="0" role="button">'+
        '<title>'+esc(L.emptyAgentTip)+'</title>'+
        rect(d.x,d.y,d.w,d.h,'#f4fbf7',12,' class="slot-frame" stroke="#68b596" stroke-width="1.6" stroke-dasharray="6 5"')+
        circle(d.x+d.w/2,d.y+36,12,'#dcf5e9')+line('M'+(d.x+d.w/2-5.5)+' '+(d.y+36)+'h11M'+(d.x+d.w/2)+' '+(d.y+30.5)+'v11','#0d7a55',2.2)+
        textAt(d.x+d.w/2,d.y+66,esc(L.openDesk),11.5,'#2c6650',700)+
        '</g>'
    }
    return ''
  }

  const busy=o.state==='busy', load=o.state==='loading', wait=o.state==='waiting'
  const stCls=wait?' is-wait':busy?' is-busy':load?' is-load':''
  const disp=displayName(o)
  const title=disp.length>11?disp.slice(0,10)+'…':disp
  const stTxt=stateText(o)
  const pillBg=wait?'#dc2626':busy?'#ea580c':load?'#2563eb':o.state==='idle'?'#e5f7ef':'#fee2e2'
  const pillFg=wait||busy||load?'#ffffff':o.state==='idle'?'#0b6b49':'#b91c1c'

  const monX=d.x+56, monY=d.y+34
  const monitor=
    rect(monX,monY,84,26,wait?'#450a0a':busy?'#27150e':load?'#132240':'#edf2f5',5,' stroke="'+(wait?'#dc2626':busy?'#ea580c':load?'#2563eb':'#b8c5cf')+'" stroke-width="1.4"')+
    '<g class="screen-live">'+
      rect(monX+6,monY+6,34,3.8,wait?'#fca5a5':busy?'#fdba74':'#93c5fd',1.5,' class="code-bar"')+
      rect(monX+6,monY+12.5,54,3.8,wait?'#f87171':busy?'#fb923c':'#60a5fa',1.5,' class="code-bar"')+
      rect(monX+6,monY+19,26,3.8,wait?'#fecaca':busy?'#fed7aa':'#bfdbfe',1.5,' class="code-bar"')+
    '</g>'+
    (!busy&&!load&&!wait?line('M'+(monX+30)+' '+(monY+13)+'h24','#94a3b8',2.2):'')

  return '<g class="desk-unit'+stCls+'" data-desk-id="'+esc(o.id)+'" filter="url(#cardShadow)">'+
    rect(d.x,d.y,d.w,d.h,'#ffffff',12,' class="desk-halo" stroke="#c7d3cc" stroke-width="1.5"')+
    (wait||busy||load?rect(d.x+12,d.y+1.5,d.w-24,3.5,wait?'#dc2626':busy?'#ea580c':'#2563eb',2):'')+
    (wait||busy||load?rect(d.x+2,d.y+2,d.w-4,d.h-4,'none',10,' class="desk-pulse" stroke="'+(wait?'#ef4444':busy?'#fb923c':'#60a5fa')+'" stroke-width="1.6"'):'')+
    circle(d.seatX,d.seatY-16,15,'#eff4f1',' stroke="#d5e0d9" stroke-width="1"')+
    textAt(d.x+56,d.y+25,esc(title),12.5,'#0f172a',800,'start')+
    monitor+
    rect(d.x+56,d.y+65,84,20,pillBg,10)+
    textAt(d.x+98,d.y+79,esc(stTxt),10.5,pillFg,800)+
    '</g>'
}

// =========================================================================
// v2.0 GPU Full-Load War Mode: Support Squad, Booster Station, Beams & Couriers
// =========================================================================
const HELPER_STYLES=[
  {hair:'short',hairC:'#1e293b',skin:'#f4d3bc',top:'#ea580c',pants:'#1e293b',glasses:true, headset:false},
  {hair:'pony', hairC:'#2f221d',skin:'#f7dac6',top:'#d97706',pants:'#1e293b',glasses:false,headset:true},
  {hair:'bob',  hairC:'#3b2f2f',skin:'#f6d8c3',top:'#c2410c',pants:'#1e293b',glasses:true, headset:false},
  {hair:'side', hairC:'#292524',skin:'#ecc4a8',top:'#ea580c',pants:'#0f172a',glasses:false,headset:true},
]

function clipText(s,max){const t=String(s||'');return t.length>max?t.slice(0,max-1)+'…':t}

function helperSeatedSvg(idx,prop){
  const p=HELPER_STYLES[idx%HELPER_STYLES.length]
  let upper=rect(-10,-41,20,22,p.top,6,INK_STROKE)+
    path('M-4.5 -41L0 -36L4.5 -41','#ffffffdd')+
    rect(-7.5,-29,15,4,'#fed7aa',1.5)+
    g('',humanHead(p,false,false),'head')
  for(const d of [-1,1]){
    const arm=rect(-2.8,0,5.6,15.5,p.top,2.8,INK_STROKE)+circle(0,16.5,2.6,p.skin)
    const r=prop==='fan'&&d===1?-42:d*28
    upper+=at(d*10.6,-38,g('rotate('+r+')',g('',arm,d<0?'armA':'armB')))
  }
  const s=rect(-6.5,-8,4.8,6.5,p.pants,2)+rect(1.7,-8,4.8,6.5,p.pants,2)+g('',upper,'torso')
  return g('scale(0.76)',s,'helper-actor')
}

function ellipseBlade(cx,cy,deg){
  return '<g transform="translate('+cx+' '+cy+') rotate('+deg+')"><ellipse cx="0" cy="-4.8" rx="2.5" ry="4.8" fill="#fb923c" fill-opacity="0.88"/></g>'
}
function deskFanSvg(x,y){
  return at(x,y,
    rect(-7,12,14,3.5,'#64748b',1.5)+
    line('M0 12v-7','#64748b',2.5)+
    circle(0,-3,10.5,'#fff7ed',' stroke="#ea580c" stroke-width="1.6"')+
    '<g class="fan-blades">'+ellipseBlade(0,-3,0)+ellipseBlade(0,-3,120)+ellipseBlade(0,-3,240)+'</g>'+
    circle(0,-3,2.5,'#c2410c')+
    g('',line('M13 -8q4 -2 8 0M14 -3q4 -2 8 0M13 2q4 -2 8 0','#38bdf8',1.3),'wind-gust')
  )
}
function paperStackSvg(x,y,count=3){
  let s=''
  for(let i=0;i<count;i++){
    const dy=-i*4
    s+=rect(-11,dy-2,22,6,i%2?'#fff7ed':'#ffffff',1.8,' stroke="#d97706" stroke-width="1"')+line('M-7 '+(dy+1)+'h10','#fb923c',1.1)
  }
  return at(x,y,s)
}
function coffeeTrayProp(){
  return at(11,-24,
    rect(-9,3,18,2.6,'#78350f',1.2)+
    rect(-6,-5,6.5,8,'#ffffff',1.6,' stroke="#94a3b8" stroke-width="1.1"')+
    rect(-5,-4,4.5,1.8,'#7c4a2d',1)+
    rect(1.5,-4,6,7,'#dbeafe',1.6,' stroke="#38bdf8" stroke-width="1.1"')+
    g('',line('M-3 -7q-1.5 -3 0 -5M-1 -7q-1.5 -3 0 -5','#64748b',1.1),'steam')
  )
}
function fileBundleProp(glow=false){
  return at(10,-25,
    rect(-8,-6,16,11,glow?'#ffedd5':'#ffffff',2,' stroke="'+(glow?'#ea580c':'#64748b')+'" stroke-width="1.3"')+
    rect(-6,-9,14,10,glow?'#fed7aa':'#f8fafc',2,' stroke="'+(glow?'#c2410c':'#94a3b8')+'" stroke-width="1.1"')+
    line('M-3 -5h8M-3 -2h6',glow?'#ea580c':'#64748b',1.3)
  )
}
function courierSvg(kind,carryingGlow=false){
  const p=kind==='coffee'
    ?{hair:'pony',hairC:'#2f221d',skin:'#f7dac6',top:'#f97316',pants:'#1e293b',glasses:false,headset:false}
    :{hair:'short',hairC:'#1e293b',skin:'#f4d3bc',top:'#d97706',pants:'#0f172a',glasses:true,headset:false}
  let s=''
  for(const d of [-1,1]){
    const leg=rect(-3.1,0,6.2,17,p.pants,3)+rect(-3.3,15,7.8,3.8,'#0f172a',2)
    s+=at(d*4.1,-19,g('',leg,d<0?'legA':'legB'))
  }
  let upper=rect(-10,-40,20,22,p.top,6,INK_STROKE)+
    rect(-7,-31,14,4,'#fff7ed',1.5)+
    g('',humanHead(p,false,false),'head')+
    path('M-11 -60Q0 -69 11 -60Z','#ea580c')+
    rect(3,-61,11,3,'#c2410c',1.5)
  for(const d of [-1,1]){
    const arm=rect(-2.7,0,5.4,15,p.top,2.7,INK_STROKE)+circle(0,16,2.5,p.skin)
    const r=d===1?-48:18
    upper+=at(d*10.4,-37,g('rotate('+r+')',g('',arm,d<0?'armA':'armB')))
  }
  upper+=kind==='coffee'?coffeeTrayProp():fileBundleProp(carryingGlow)
  s+=g('',upper,'torso')
  return g('scale(0.78)',s)
}

function renderPowerLinks(extraLinks){
  if(!extraLinks||!extraLinks.length)return ''
  let out=''
  extraLinks.forEach((lk,idx)=>{
    const x1=lk.dstRect.x+lk.dstRect.w, y1=lk.dstRect.y+lk.dstRect.h/2
    const x2=lk.srcRect.x, y2=lk.srcRect.y+lk.srcRect.h/2
    const midX=(x1+x2)/2
    const dStr=`M${x1} ${y1} C ${midX+16} ${y1}, ${midX-16} ${y2}, ${x2} ${y2}`
    const pid='aoLink_'+idx
    out+=
      '<g class="collab-link is-boost">'+
        '<path id="'+pid+'" d="'+dStr+'" fill="none" stroke="#fdba74" stroke-width="7.5" stroke-opacity="0.38" stroke-linecap="round"/>'+
        '<path d="'+dStr+'" fill="none" stroke="#ea580c" stroke-width="2.5" stroke-dasharray="8 6" stroke-linecap="round" class="link-flow"/>'+
        '<circle r="3.5" fill="#fff7ed" stroke="#ea580c" stroke-width="1.6">'+
          '<animateMotion dur="'+(1.25+(idx%3)*0.22).toFixed(2)+'s" repeatCount="indefinite" rotate="auto"><mpath href="#'+pid+'"/></animateMotion>'+
        '</circle>'+
        '<circle r="2.5" fill="#f97316" opacity="0.9">'+
          '<animateMotion dur="'+(1.25+(idx%3)*0.22).toFixed(2)+'s" begin="-0.62s" repeatCount="indefinite" rotate="auto"><mpath href="#'+pid+'"/></animateMotion>'+
        '</circle>'+
        circle(x1,y1,4.3,'#ea580c',' stroke="#ffffff" stroke-width="1.4"')+
        circle(x2,y2,4.3,'#ea580c',' stroke="#ffffff" stroke-width="1.4"')+
      '</g>'
  })
  return out
}

function renderBoosterStation(x,y,w,h,capInfo,busyModels,zh){
  const gpuUtil=capInfo?.gpuUtil??95
  const names=busyModels.map(m=>clipText(displayName(m),zh?6:10)).join(' · ')||(zh?'主力模型':'Active LLM')
  const narrow=w<340
  let s='<g class="war-squad" data-open="capacity" tabindex="0" role="button" filter="url(#cardShadow)">'+
    '<title>'+(zh?'GPU 满载降温补给站（点击查看容量账本）':'GPU Saturation Cooling Station (click for capacity)')+'</title>'+
    rect(x,y,w,h,'#fffaf5',12,' class="war-frame" stroke="#fb923c" stroke-width="1.8"')+
    rect(x+12,y+1.5,w-24,3.5,'#ea580c',2)+
    rect(x+2,y+2,w-4,h-4,'none',10,' class="desk-pulse" stroke="#fdba74" stroke-width="1.4"')
  const headTxt=zh
    ?(narrow?'⚡ GPU 满载护航':'⚡ GPU '+gpuUtil+'% 全速护航 · 降温补给站')
    :(narrow?'⚡ GPU Overdrive':'⚡ GPU '+gpuUtil+'% Overdrive · Cooling Bay')
  s+=circle(x+18,y+19,4.5,'#ea580c',' class="war-dot"')+
     textAt(x+29,y+23,headTxt,11.5,'#9a3412',800,'start')
  const badge=zh?(gpuUtil+'% 满载'):(gpuUtil+'% FULL')
  const bw=Math.max(58,badge.length*8.5+14)
  s+=rect(x+w-bw-10,y+9,bw,19,'#ea580c',9.5)+
     textAt(x+w-bw/2-10,y+22,esc(badge),9.8,'#ffffff',800)

  const barW=w-24
  s+=rect(x+12,y+34,barW,8,'#ffedd5',4)+
     rect(x+12,y+34,Math.round(barW*Math.min(1,Math.max(0.75,gpuUtil/100))),8,'#f97316',4,' class="heat-bar"')
  s+=deskFanSvg(x+32,y+68)
  s+=at(x+72,y+68,
    rect(-12,-7,10,14,'#ffffff',2,' stroke="#94a3b8" stroke-width="1.2"')+
    rect(-10.5,-5,7,2.2,'#7c4a2d',1)+
    rect(2,-7,10,14,'#dbeafe',2,' stroke="#38bdf8" stroke-width="1.2"')+
    line('M7 -7v-5','#ea580c',1.4)+
    g('',line('M-7 -9q-1.5 -3 0 -5M-4 -9q-1.5 -3 0 -5','#64748b',1.1),'steam')
  )
  const infoX=x+98
  const line1=zh?('主力燃烧：'+clipText(names,narrow?11:18)):('Hot: '+clipText(names,narrow?16:26))
  const line2=zh?(narrow?'冰美式＋风扇全开':'算力核心已打满 · 冰美式＋风扇给 GPU 降火'):(narrow?'Fan & iced coffee on':'Compute cores saturated · Cooling fan & coffee on')
  s+=textAt(infoX,y+61,esc(line1),11,'#7c2d12',800,'start')+
     textAt(infoX,y+78,esc(line2),10,'#b45309',600,'start')
  s+='</g>'
  return s
}

function renderFullLoadSquad(rectBox,capInfo,busyModels,zh){
  const {x,y,w,h,rows}=rectBox
  const gpuUtil=capInfo?.gpuUtil??95
  const modelNames=busyModels.map(m=>clipText(displayName(m),zh?6:10)).join(' · ')||(zh?'主力模型':'Active LLM')
  const tall=rows>=2
  let s='<g class="war-squad" data-open="capacity" tabindex="0" role="button" filter="url(#cardShadow)">'+
    '<title>'+(zh?'GPU 满载支援席：空位动态转为算力助教工班（点击看账本）':'GPU Full-Load Support Squad: idle floor becomes an active support bay')+'</title>'+
    rect(x,y,w,h,'#fffaf5',13,' class="war-frame" stroke="#fb923c" stroke-width="2"')+
    rect(x+14,y+1.5,w-28,3.8,'#ea580c',2)+
    rect(x+2,y+2,w-4,h-4,'none',11,' class="desk-pulse" stroke="#fdba74" stroke-width="1.4"')

  const headTxt=zh
    ?('⚡ 全速算力支援席 · 助教团协助主力消化 GPU '+gpuUtil+'%')
    :('⚡ GPU Support Squad · Backing '+gpuUtil+'% Compute Load')
  s+=circle(x+18,y+19,4.5,'#ea580c',' class="war-dot"')+
     textAt(x+29,y+23,headTxt,11.8,'#9a3412',800,'start')
  const chipTxt=zh?('正支援：'+clipText(modelNames,14)):('Backing: '+clipText(modelNames,18))
  const chipW=Math.min(196,Math.max(100,chipTxt.length*(zh?10:6.6)+18))
  if(w>=460){
    s+=rect(x+w-chipW-10,y+9,chipW,19,'#ffedd5',9.5,' stroke="#fdba74" stroke-width="1"')+
       textAt(x+w-chipW/2-10,y+22,esc(chipTxt),9.8,'#c2410c',800)
  }

  const roles=zh?[
    {label:'喂数据',  sub:'搬上下文', prop:'paper'},
    {label:'并发推理',sub:'槽位全开', prop:'screen'},
    {label:'结果落盘',sub:'归档写盘', prop:'output'},
    {label:'给GPU降温',sub:'风扇补给',prop:'fan'},
  ]:[
    {label:'Feed Data',sub:'Context',  prop:'paper'},
    {label:'Parallel', sub:'Slots',    prop:'screen'},
    {label:'Write Out',sub:'Streaming',prop:'output'},
    {label:'Cool GPU', sub:'Fan+Cafe', prop:'fan'},
  ]

  if(tall){
    const tableX=x+24, tableY=y+112, tableW=w-48, tableH=46
    const cols=Math.min(4,Math.max(2,Math.floor(tableW/140)))
    const step=tableW/cols
    const barX=x+24, barY=y+36, barW=w-48
    s+=rect(barX,barY,barW,9,'#ffedd5',4.5)+
       rect(barX,barY,Math.round(barW*Math.min(1,Math.max(0.75,gpuUtil/100))),9,'#f97316',4.5,' class="heat-bar"')
    for(let i=0;i<cols;i++){
      const hx=tableX+step*(i+0.5)
      s+=g('translate('+hx.toFixed(1)+' '+(tableY+16)+')',helperSeatedSvg(i,roles[i].prop),'helper-seat'+(i%2?' helper-alt':''))
    }
    s+=rect(tableX,tableY,tableW,tableH,'#fef3e2',9,' stroke="#f3c593" stroke-width="1.6"')+
       rect(tableX+4,tableY+3,tableW-8,6,'#fffaf2',3)
    for(let i=0;i<cols;i++){
      const cx=tableX+step*(i+0.5), r=roles[i]
      if(r.prop==='paper'){
        s+=paperStackSvg(cx-34,tableY+24,4)+
           rect(cx-8,tableY+9,46,24,'#27150e',4,' stroke="#ea580c" stroke-width="1.3"')+
           '<g class="screen-live">'+rect(cx-3,tableY+14,24,3.5,'#fdba74',1.5,' class="code-bar"')+rect(cx-3,tableY+20,34,3.5,'#fb923c',1.5,' class="code-bar"')+rect(cx-3,tableY+26,18,3.5,'#fed7aa',1.5,' class="code-bar"')+'</g>'
      }else if(r.prop==='screen'){
        s+=rect(cx-42,tableY+8,40,24,'#27150e',4,' stroke="#ea580c" stroke-width="1.3"')+
           rect(cx+2,tableY+8,40,24,'#1e293b',4,' stroke="#f97316" stroke-width="1.3"')+
           '<g class="screen-live">'+rect(cx-37,tableY+13,26,3.5,'#fb923c',1.5,' class="code-bar"')+rect(cx-37,tableY+19,30,3.5,'#fdba74',1.5,' class="code-bar"')+path('M'+(cx+7)+' '+(tableY+25)+'L'+(cx+14)+' '+(tableY+16)+'L'+(cx+21)+' '+(tableY+22)+'L'+(cx+29)+' '+(tableY+13)+'L'+(cx+37)+' '+(tableY+19),'none','#34d399',1.8)+'</g>'
      }else if(r.prop==='output'){
        s+=rect(cx-40,tableY+9,42,24,'#27150e',4,' stroke="#ea580c" stroke-width="1.3"')+
           '<g class="screen-live">'+rect(cx-35,tableY+14,30,3.5,'#34d399',1.5,' class="code-bar"')+rect(cx-35,tableY+20,22,3.5,'#fb923c',1.5,' class="code-bar"')+'</g>'+
           rect(cx+10,tableY+13,26,20,'#fed7aa',4,' stroke="#c2410c" stroke-width="1.3"')+textAt(cx+23,tableY+27,'✓',12,'#9a3412',800)
      }else{
        s+=deskFanSvg(cx-24,tableY+20)+
           rect(cx+10,tableY+16,9,13,'#ffffff',2,' stroke="#94a3b8" stroke-width="1.2"')+rect(cx+11.5,tableY+18,6,2.2,'#7c4a2d',1)+
           rect(cx+23,tableY+16,9,13,'#dbeafe',2,' stroke="#38bdf8" stroke-width="1.2"')+line('M'+(cx+27)+' '+(tableY+16)+'v-5','#ea580c',1.4)
      }
      s+=rect(cx-48,tableY+tableH+8,96,20,'#fff1e6',10,' stroke="#fdba74" stroke-width="1.2"')+
         textAt(cx,tableY+tableH+21.5,r.label+' · '+r.sub,9.5,'#9a3412',800)
    }
  }else{
    const cols=w>=560?4:w>=400?3:2
    const padX=12, gapX=8
    const slotW=(w-padX*2-gapX*(cols-1))/cols
    for(let i=0;i<cols;i++){
      const sx=x+padX+i*(slotW+gapX), sy=y+32, sh=52
      const r=roles[i]
      s+=rect(sx,sy,slotW,sh,'#ffffff',9,' stroke="#fed7aa" stroke-width="1.2"')
      s+=circle(sx+22,sy+sh/2+3,13,'#fff1e6',' stroke="#fdba74" stroke-width="1"')
      s+=g('translate('+(sx+22).toFixed(1)+' '+(sy+sh-5)+') scale(0.84)',helperSeatedSvg(i,r.prop),'helper-seat'+(i%2?' helper-alt':''))
      const px=sx+43, pw=slotW-50
      if(r.prop==='fan'){
        s+=at(px+16,sy+20,deskFanSvg(0,0),0.68)
        s+=rect(px+34,sy+12,8,12,'#dbeafe',1.8,' stroke="#38bdf8" stroke-width="1"')+
           rect(px+45,sy+12,8,12,'#ffffff',1.8,' stroke="#94a3b8" stroke-width="1"')+rect(px+46,sy+13.5,6,2,'#7c4a2d',1)
      }else{
        s+=rect(px,sy+7,pw,20,'#27150e',4,' stroke="#ea580c" stroke-width="1.2"')+
           '<g class="screen-live">'+
             rect(px+5,sy+11,Math.min(36,pw*0.55),3.2,r.prop==='output'?'#34d399':'#fb923c',1.4,' class="code-bar"')+
             rect(px+5,sy+17,Math.min(48,pw*0.72),3.2,'#fdba74',1.4,' class="code-bar"')+
           '</g>'
      }
      s+=rect(px,sy+31,pw,16,'#ffedd5',8)+
         textAt(px+pw/2,sy+42.5,r.label,9.5,'#9a3412',800)
    }
  }
  s+='</g>'
  return s
}

const officeScene=(()=>{
  const actors=new Map()
  let svgRoot,deskLayer,linkLayer,actorLayer,courierLayer,clock=0,frame=0,last=0,nextStroll=4,lastLang=''
  let paused=matchMedia('(prefers-reduced-motion: reduce)').matches
  let stayAtDesk=false
  let active=false,visible=new Set()
  let deskAssign=new Map(),loungeAssign=new Map()
  let couriers=[],courierActive=false,busyModelYs=[],warHomeY=410,cheerTimer=0,cheerActorId=null,cheerText=''
  const CHEER_ZH=['GPU满载 · 让路中','大佬辛苦了 ☕','排队候场中','算力全速运转']
  const CHEER_EN=['GPU full · Making way','Keep crushing it ☕','Standing by','Full throttle!']

  const motionBtn=document.getElementById('motion')
  const seatingBtn=document.getElementById('seating')

  function syncButtons(){
    const zh=window.currentLang==='zh'
    motionBtn.setAttribute('aria-pressed',String(paused))
    motionBtn.textContent=paused?(zh?'▷ 播放':'▷ Play'):(zh?'Ⅱ 暂停':'Ⅱ Pause')
    document.getElementById('office').classList.toggle('still',paused)
    seatingBtn.setAttribute('aria-pressed',String(stayAtDesk))
    seatingBtn.textContent=stayAtDesk?(zh?'全员留工位':'Stay at Desk'):(zh?'待命去休息廊':'Lounge on Idle')
  }
  motionBtn.onclick=()=>{paused=!paused;syncButtons()}
  seatingBtn.onclick=()=>{
    stayAtDesk=!stayAtDesk
    syncButtons()
    for(const a of actors.values()){
      const target=desiredTarget(a)
      if(target)goTo(a,target,false)
    }
  }

  function buildPath(ax,ay,tx,ty){
    const pts=[]
    if(Math.hypot(tx-ax,ty-ay)<2)return pts
    const cy=206, doors=[156,563,946]
    const sameRoom=(a,b)=>Math.floor(a/360)===Math.floor(b/360)
    if(ay<200&&ty<200){
      if(sameRoom(ax,tx)){pts.push({x:tx,y:ty});return pts}
      const d1=doors.reduce((b,d)=>Math.abs(d-ax)<Math.abs(b-ax)?d:b)
      const d2=doors.reduce((b,d)=>Math.abs(d-tx)<Math.abs(b-tx)?d:b)
      pts.push({x:d1,y:cy},{x:d2,y:cy},{x:tx,y:ty})
      return pts
    }
    if(ay<200){
      const d1=doors.reduce((b,d)=>Math.abs(d-ax)<Math.abs(b-ax)?d:b)
      pts.push({x:d1,y:ay},{x:d1,y:cy},{x:tx,y:cy},{x:tx,y:ty})
    }else if(ty<200){
      const d2=doors.reduce((b,d)=>Math.abs(d-tx)<Math.abs(b-tx)?d:b)
      pts.push({x:ax,y:cy},{x:d2,y:cy},{x:d2,y:ty},{x:tx,y:ty})
    }else{
      pts.push({x:ax,y:cy},{x:tx,y:cy},{x:tx,y:ty})
    }
    return pts
  }

  const isSummoned=a=>a.o.state==='busy'||a.o.state==='loading'||a.o.state==='waiting'

  function pickLounge(o){
    if(loungeAssign.has(o.id))return LOUNGE_SPOTS[loungeAssign.get(o.id)]
    const used=new Set(loungeAssign.values())
    const pref=o.kind==='model'?['study','living','cafe']:['cafe','living','study']
    for(const room of pref){
      for(let i=0;i<LOUNGE_SPOTS.length;i++){
        if(LOUNGE_SPOTS[i].room===room&&!used.has(i)){loungeAssign.set(o.id,i);return LOUNGE_SPOTS[i]}
      }
    }
    for(let i=0;i<LOUNGE_SPOTS.length;i++){
      if(!used.has(i)){loungeAssign.set(o.id,i);return LOUNGE_SPOTS[i]}
    }
    const idx=animalIndex(o.id)%LOUNGE_SPOTS.length
    loungeAssign.set(o.id,idx)
    return LOUNGE_SPOTS[idx]
  }

  function desiredTarget(a){
    const desk=deskAssign.get(a.o.id)
    if(isSummoned(a)||stayAtDesk||!desk){
      if(desk)return {x:desk.seatX,y:desk.seatY,pose:a.o.state==='waiting'?'waiting':a.o.state==='busy'?'work':a.o.state==='loading'?'loading':'desk',atDesk:true,compact:!!desk.compact}
    }
    const sp=pickLounge(a.o)
    return {x:sp.x,y:sp.y,pose:sp.pose,atDesk:false,compact:false}
  }

  function goTo(a,target,urgent){
    a.target=target
    a.route=buildPath(a.x,a.y,target.x,target.y)
    if(!a.route.length){settle(a);return}
    if(urgent){a.notice=clock+0.22;paint(a,'called',1,false,false)}
    else a.notice=0
    updateBadge(a)
  }

  function paint(a,pose,dir=1,away=false,compact=false){
    const key=[pose,dir,away,compact,a.o.state].join(':')
    if(a.paintKey===key)return
    a.paintKey=key
    a.pose=pose
    a.el.dataset.pose=pose
    a.figure.innerHTML=g('scale('+dir+' 1)',humanBody(a.o,pose,away,compact))
  }

  function phase(a){
    if(!a.route.length||!isSummoned(a))return ''
    const zh=window.currentLang==='zh'
    return clock<a.notice?(zh?'响应':'Alert'):(zh?'赶回工位':'Heading to desk')
  }

  function updateBadge(a){
    const o=a.o, walking=a.route.length>0, summoned=isSummoned(a)
    const disp=displayName(o)
    const title=disp.length>11?disp.slice(0,10)+'…':disp
    const cheering=courierActive&&!walking&&o.state==='idle'&&cheerActorId===o.id&&cheerText
    const st=cheering?cheerText:(phase(a)||stateText(o))
    const color=cheering?'#c2410c':({busy:'#ea580c',idle:'#0d7a55',loading:'#2563eb',offline:'#b91c1c',unknown:'#8b5e3c'}[o.state]||'#0d7a55')
    const atDesk=!walking&&a.target&&a.target.atDesk
    const key=[title,st,color,walking,atDesk,o.state,!!cheering].join(':')
    if(a.badgeKey!==key){
      const bw=Math.max(54,st.length*(window.currentLang==='zh'?10:6.8)+18)
      const nw=Math.max(66,title.length*8.5+22)
      const showAlways=(walking&&summoned)||!!cheering
      const topPill=at(0,atDesk?-54:-66,g('',
        rect(-bw/2,-11,bw,20,cheering?'#fff7ed':color,10,cheering?' stroke="#fb923c" stroke-width="1.3"':'')+
        path('M-4 9L0 13L4 9Z',cheering?'#fb923c':color)+
        textAt(0,2.5,esc(st),10,cheering?'#9a3412':'#ffffff',800),
        showAlways?'workCaption':'idleCaption'))
      const nameTag=!atDesk?at(0,11,
        rect(-nw/2,-9.5,nw,19,'#ffffff',9.5,' stroke="#b8c5cf" stroke-width="1.3"')+
        circle(-nw/2+8.5,0,3.2,color)+
        textAt(4,3.8,esc(title),10.5,'#0f172a',700)):''
      a.badge.innerHTML=topPill+nameTag
      a.badgeKey=key
    }
    const ind=document.getElementById('transit-'+animalIndex(o.id))
    if(ind)ind.textContent=phase(a)
    a.el.setAttribute('aria-label',disp+' · '+stateText(o))
    a.el.querySelector('title').textContent=disp+' · '+stateText(o)+' — '+displayDetail(o)
  }

  function settle(a){
    a.route=[];a.notice=0;a.wait=clock+14+Math.random()*14
    const t=a.target||{pose:'chat',atDesk:false,compact:false}
    const pose=a.o.state==='waiting'?'waiting':a.o.state==='busy'?'work':a.o.state==='loading'?'loading':t.atDesk?'desk':t.pose
    paint(a,pose,1,false,!!t.compact)
    a.el.setAttribute('transform','translate('+a.x.toFixed(1)+' '+a.y.toFixed(1)+')')
    updateBadge(a)
  }

  function advance(a,dt){
    if(!a.route.length||clock<a.notice)return
    const next=a.route[0], dx=next.x-a.x, dy=next.y-a.y, dist=Math.hypot(dx,dy)
    const run=isSummoned(a), spd=run?400:175, step=spd*dt
    const horiz=Math.abs(dx)>=Math.abs(dy)
    const dir=horiz?(dx>=0?1:-1):(a.dir||1)
    a.dir=dir
    paint(a,run?'run':'go',dir,!horiz&&dy<0,false)
    if(dist<=step+0.5){
      a.x=next.x;a.y=next.y;a.route.shift()
      if(!a.route.length){settle(a);return}
    }else{a.x+=dx/dist*step;a.y+=dy/dist*step}
    a.el.setAttribute('transform','translate('+a.x.toFixed(1)+' '+a.y.toFixed(1)+')')
    updateBadge(a)
  }

  function gentleStroll(){
    if(stayAtDesk)return
    if([...actors.values()].some(a=>a.route.length))return
    const idleReady=[...actors.values()].filter(a=>a.o.state==='idle'&&!a.route.length&&a.wait<=clock&&visible.has(a.o.id))
    if(!idleReady.length)return
    const a=idleReady.sort((x,y)=>x.wait-y.wait)[0]
    const used=new Set(loungeAssign.values())
    const freeIdx=LOUNGE_SPOTS.map((_,i)=>i).filter(i=>!used.has(i))
    if(!freeIdx.length){a.wait=clock+10;return}
    const pick=freeIdx[Math.floor(Math.random()*freeIdx.length)]
    loungeAssign.set(a.o.id,pick)
    const sp=LOUNGE_SPOTS[pick]
    goTo(a,{x:sp.x,y:sp.y,pose:sp.pose,atDesk:false,compact:false},false)
  }

  function courierRoute(c){
    const ys=busyModelYs.length?busyModelYs:[310]
    const ty=ys[c.targetIdx%ys.length]
    if(c.kind==='coffee'){
      if(c.leg==='out')return [{x:156,y:178},{x:156,y:206},{x:438,y:206},{x:438,y:ty}]
      return [{x:438,y:206},{x:156,y:206},{x:156,y:178},{x:112,y:132}]
    }
    if(c.leg==='out')return [{x:438,y:warHomeY},{x:438,y:ty}]
    return [{x:438,y:warHomeY},{x:470,y:warHomeY}]
  }

  function paintCourier(c){
    const zh=window.currentLang==='zh'
    const carryingGlow=c.kind==='data'&&c.leg==='back'
    const tag=c.wait>clock
      ?(c.kind==='coffee'?(c.leg==='out'?(zh?'☕ 续杯!':'☕ Refill!'):(zh?'☕ 接咖啡':'☕ Brewing')):(c.leg==='out'?(zh?'📦 喂料!':'📦 Fed!'):(zh?'✨ 归档':'✨ Saved')))
      :(c.kind==='coffee'?(c.leg==='out'?(zh?'☕ 送咖啡':'☕ Coffee'):(zh?'去续杯':'Refilling')):(c.leg==='out'?(zh?'📦 送数据':'📦 Feed'):(zh?'✨ 拿产出':'✨ Output')))
    const pose=c.wait>clock?'idle':'run'
    const key=[c.dir,carryingGlow,pose,tag,zh].join(':')
    if(c.paintKey===key)return
    c.paintKey=key
    c.el.dataset.pose=pose
    const bw=Math.max(48,tag.length*(zh?9.2:6.5)+14)
    c.el.innerHTML=
      '<title>'+(zh?(c.kind==='coffee'?'满载后勤员：给发烫的 GPU 模型送冰美式补给':'数据搬运员：在支援席与满载模型之间搬运数据'):(c.kind==='coffee'?'Support runner delivering iced coffee to saturated GPU models':'Data courier shuttling context & outputs between squad and GPU'))+'</title>'+
      oval(0,0,9.5,2.6,'rgba(15,23,42,.16)')+
      g('scale('+(c.dir||1)+' 1)',courierSvg(c.kind,carryingGlow))+
      at(0,-60,rect(-bw/2,-9,bw,16.5,'#ea580c',8.2)+path('M-3 7.5L0 10.5L3 7.5Z','#ea580c')+textAt(0,2,esc(tag),9.2,'#ffffff',800))
  }

  function syncCouriers(enable){
    if(!courierLayer)return
    if(!enable){
      if(couriers.length){couriers=[];courierLayer.innerHTML=''}
      courierActive=false
      if(cheerActorId){
        const old=actors.get(cheerActorId)
        cheerActorId=null;cheerText=''
        if(old)updateBadge(old)
      }
      return
    }
    courierActive=true
    if(!couriers.length){
      const specs=[
        {kind:'coffee',x:290,y:206,dir:1,leg:'out',targetIdx:0,spd:142},
        {kind:'data',  x:438,y:Math.min(520,warHomeY),dir:-1,leg:'out',targetIdx:busyModelYs.length>1?1:0,spd:128},
      ]
      couriers=specs.map((sp,idx)=>{
        const el=document.createElementNS('http://www.w3.org/2000/svg','g')
        el.setAttribute('class','courier')
        el.style.setProperty('--delay',(-(idx*0.35)).toFixed(2)+'s')
        courierLayer.append(el)
        const c={...sp,el,route:[],wait:0,paintKey:''}
        c.route=courierRoute(c)
        paintCourier(c)
        el.setAttribute('transform','translate('+c.x.toFixed(1)+' '+c.y.toFixed(1)+')')
        return c
      })
    }
  }

  function advanceCouriers(dt){
    if(!courierActive||!couriers.length)return
    for(const c of couriers){
      if(c.wait>clock){paintCourier(c);continue}
      if(!c.route.length){
        c.leg=c.leg==='out'?'back':'out'
        if(c.leg==='out')c.targetIdx=(c.targetIdx+1)%Math.max(1,busyModelYs.length)
        c.route=courierRoute(c)
      }
      const next=c.route[0], dx=next.x-c.x, dy=next.y-c.y, dist=Math.hypot(dx,dy)
      const step=c.spd*dt
      if(Math.abs(dx)>1.5)c.dir=dx>=0?1:-1
      else if(c.kind==='coffee'&&c.leg==='out'&&dy>0)c.dir=-1
      if(dist<=step+0.5){
        c.x=next.x;c.y=next.y;c.route.shift()
        if(!c.route.length)c.wait=clock+(c.leg==='out'?1.5:0.9)
      }else{c.x+=dx/dist*step;c.y+=dy/dist*step}
      paintCourier(c)
      c.el.setAttribute('transform','translate('+c.x.toFixed(1)+' '+c.y.toFixed(1)+')')
    }
    if(clock>cheerTimer){
      cheerTimer=clock+5.2
      const prevId=cheerActorId
      const idleUp=[...actors.values()].filter(a=>a.o.state==='idle'&&!a.route.length&&a.y<200&&visible.has(a.o.id))
      if(idleUp.length){
        const pick=idleUp[Math.floor(clock/5.2)%idleUp.length]
        const lines=window.currentLang==='zh'?CHEER_ZH:CHEER_EN
        cheerActorId=pick.o.id
        cheerText=lines[Math.floor(clock/5.2)%lines.length]
        updateBadge(pick)
      }else{cheerActorId=null;cheerText=''}
      if(prevId&&prevId!==cheerActorId&&actors.has(prevId))updateBadge(actors.get(prevId))
    }
  }

  function tick(t){
    frame=requestAnimationFrame(tick)
    if(t-last<30)return
    const dt=Math.min(0.08,(t-last)/1000)
    last=t
    if(!active||paused||document.hidden||document.body.classList.contains('stale')||document.getElementById('dialog').open)return
    clock+=dt
    if(clock>nextStroll){gentleStroll();nextStroll=clock+7+Math.random()*5}
    for(const a of actors.values())advance(a,dt)
    advanceCouriers(dt)
    const sorted=[...actors.values()].sort((x,y)=>x.y-y.y||x.order-y.order)
    sorted.forEach((a,i)=>{if(actorLayer.children[i]!==a.el)actorLayer.insertBefore(a.el,actorLayer.children[i]||null)})
  }

  function labels(){
    return window.currentLang==='zh'?{
      cafe:'茶水间 · CAFE',lounge:'客厅休息区 · LOUNGE',loungeSub:'待命员工在此放松',
      loungeHot:'🔥 GPU 满载作战中 · 待命员工让路候场',
      study:'静读隔间 · STUDY',modelZone:'AI 模型区（显存）',agentZone:'AI 员工区（Agent / 脚本工位）',
      emptyModelTip:'可新增本地模型空工位（点击查看显存账本）',emptyAgentTip:'可新增业务员工空工位',
      nearRedline:'点击查看内存防爆与瘦身方案 ›',openDesk:'可新增工位',openBudget:'点看容量账本 ›',
      noBusy:'当前没有忙碌中的员工，全员在上方休闲区待命。',noMatch:'当前筛选条件下没有员工。',
    }:{
      cafe:'CAFE BAR',lounge:'LOUNGE',loungeSub:'Idle workers relax here',
      loungeHot:'🔥 GPU Saturated · Idle staff making way',
      study:'QUIET STUDY',modelZone:'Local LLMs (VRAM)',agentZone:'AI Agent Floor (CPU / RAM Desks)',
      emptyModelTip:'Open model capacity slot (click for VRAM budget)',emptyAgentTip:'Open agent desk',
      nearRedline:'Click to open Memory Guard & cleanup ›',openDesk:'Open Desk',openBudget:'View budget ›',
      noBusy:'No active workers right now — everyone is relaxing in the lounge.',noMatch:'No matching workers.',
    }
  }

  function init(parent,L){
    parent.innerHTML='<div class="pan"><svg class="scene" id="studioSvg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1120 700" role="group" aria-label="Agent Office">'+
      studioBackdrop(L)+
      '<g id="desks"></g>'+
      '<g id="links"></g>'+
      '<g id="actors"></g>'+
      '<g id="couriers"></g>'+
      '</svg><div id="noMatch" class="empty" hidden></div></div><div id="spill"></div>'
    svgRoot=parent.querySelector('svg.scene')
    deskLayer=parent.querySelector('#desks')
    linkLayer=parent.querySelector('#links')
    actorLayer=parent.querySelector('#actors')
    courierLayer=parent.querySelector('#couriers')
    couriers=[]
    for(const a of actors.values())actorLayer.append(a.el)
    if(!frame)frame=requestAnimationFrame(tick)
  }

  function drawRoom(parent,staff,list,filter,capInfo){
    active=true
    motionBtn.hidden=false
    seatingBtn.hidden=false
    syncButtons()
    const L=labels()
    if(!parent.contains(actorLayer)||lastLang!==window.currentLang){
      lastLang=window.currentLang
      init(parent,L)
    }

    const zh=window.currentLang==='zh'
    const modelStaff=staff.filter(o=>o.kind==='model')
    const busyModels=modelStaff.filter(o=>o.state==='busy')
    const gpuHot=!!capInfo.gpuComputeHot&&busyModels.length>0
    svgRoot.classList.toggle('high-load',gpuHot)

    const lSub=svgRoot.querySelector('#lounge-sub')
    if(lSub)lSub.textContent=gpuHot?L.loungeHot:L.loungeSub

    const agentStaff=staff.filter(o=>o.kind!=='model')
    const tier=capInfo.tier
    const freeSmall=capInfo.smallCap
    const freeLarge=capInfo.largeCap
    const modelDesks=buildModelDesks(modelStaff.length+1)

    deskAssign.clear()
    let desksHtml=''
    for(let i=0;i<modelDesks.length;i++){
      const o=modelStaff[i]
      if(o)deskAssign.set(o.id,modelDesks[i])
      const availIdx=i-modelStaff.length
      let meta=null
      if(availIdx===0&&freeSmall===0){
        const hog=capInfo.idleHogs&&capInfo.idleHogs[0]
        meta={
          available:false,
          redline:zh?'🧯 显存接近安全红线（0 空位）':'🧯 Safe VRAM Limit Reached (0 Open)',
          sub:hog
            ?(zh?('可先卸载闲置模型 '+displayName(hog)+' 释放 '+hog.gb+'G ›'):('Unload idle '+displayName(hog)+' to free '+hog.gb+'G ›'))
            :L.nearRedline,
        }
      }else if(availIdx===0&&gpuHot){
        meta={
          gpuHot:true,
          label:zh?('GPU 算力已达 '+capInfo.gpuUtil+'%（满载运行）'):('GPU Compute at '+capInfo.gpuUtil+'% (Saturated)'),
          sub:zh?('显存虽剩 '+Math.round(capInfo.gpuAvail)+' GiB，但计算核已打满，暂不宜叠加推理'):(Math.round(capInfo.gpuAvail)+' GiB VRAM spare, but compute cores are full'),
        }
      }else if(availIdx===0&&freeSmall>0){
        meta={
          available:true,
          label:zh?('＋ 可新增 '+freeSmall+' 个 '+tier.smallLabel+' 或 '+freeLarge+' 个 '+tier.largeLabel+' 模型'):('＋ Fits +'+freeSmall+'× '+tier.smallLabel+' or +'+freeLarge+'× '+tier.largeLabel+' models'),
          sub:zh?('安全显存余 '+Math.round(capInfo.gpuAvail)+' GiB · 点击看账本 ›'):(Math.round(capInfo.gpuAvail)+' GiB safe VRAM spare · click for budget ›'),
        }
      }else if(availIdx>0&&!gpuHot&&availIdx<freeSmall){
        meta={
          available:true,
          label:zh?'＋ 可新增本地模型空位':'＋ Open Local Model Slot',
          sub:zh?('约 '+tier.smallGb+' GiB / 个 ('+tier.smallLabel+')'):('~'+tier.smallGb+' GiB each ('+tier.smallLabel+')'),
        }
      }
      desksHtml+=renderModelDesk(modelDesks[i],o,meta,L)
    }

    // Dynamic 4x4 Business / Agent Floor:
    // During GPU saturation, elevate the Support Squad & Cooling Bay into spotlight rows while keeping every real agent desk!
    const freeAgentCount=capInfo.freeAgents
    const placedAgents=[]
    let warRect=null, cursor=0, hasBooster=false

    if(gpuHot&&agentStaff.length>0){
      const activeAgents=agentStaff
        .filter(o=>o.state==='waiting'||o.state==='busy'||o.state==='loading')
        .sort((a,b)=>Number(b.state==='waiting')-Number(a.state==='waiting')||Number(b.state==='busy')-Number(a.state==='busy'))
      const idleAgents=agentStaff.filter(o=>!(o.state==='waiting'||o.state==='busy'||o.state==='loading'))

      // 1) Active & approval-waiting agents take row 0+ first
      for(const o of activeAgents){
        if(cursor>=AGENT_CAP)break
        const cell=AGENT_DESKS[cursor]
        deskAssign.set(o.id,cell)
        desksHtml+=renderAgentDesk(cell,o,null,L)
        placedAgents.push(o)
        cursor++
      }

      const idleRowsNeeded=Math.ceil(idleAgents.length/AGENT_COLS)
      const curRowEnd=cursor===0?0:Math.ceil(cursor/AGENT_COLS)
      const remColsInRow=cursor>0&&cursor%AGENT_COLS!==0?(AGENT_COLS-cursor%AGENT_COLS):0

      // 2) If active agents leave 2-3 open columns on their current row AND idle staff fit below, place Cooling Booster right beside them!
      if(remColsInRow>=2&&curRowEnd+idleRowsNeeded<=AGENT_ROWS){
        const r=Math.floor(cursor/AGENT_COLS), c=cursor%AGENT_COLS
        const bx=458+c*160, by=260+r*103, bw=remColsInRow*150+(remColsInRow-1)*10
        desksHtml+=renderBoosterStation(bx,by,bw,92,capInfo,busyModels,zh)
        hasBooster=true
        if(!warRect)warRect={x:bx,y:by,w:bw,h:92,rows:1}
        cursor=(r+1)*AGENT_COLS
      }else if(cursor%AGENT_COLS!==0&&curRowEnd+1+idleRowsNeeded<=AGENT_ROWS){
        cursor=curRowEnd*AGENT_COLS
      }

      // 3) If ≥1 full row is spare above idle staff, render the 4-Helper Full-Load Support Squad in spotlight row!
      const nextRow=Math.ceil(cursor/AGENT_COLS)
      const spareFullRows=AGENT_ROWS-nextRow-idleRowsNeeded
      if(spareFullRows>=1){
        const squadRows=Math.min(2,spareFullRows)
        const sy=260+nextRow*103
        const sh=squadRows*92+(squadRows-1)*11
        warRect={x:458,y:sy,w:630,h:sh,rows:squadRows}
        desksHtml+=renderFullLoadSquad(warRect,capInfo,busyModels,zh)
        cursor=(nextRow+squadRows)*AGENT_COLS
      }

      // 4) Place all permanent idle staff below (every real desk preserved, zero fabrication!)
      for(const o of idleAgents){
        if(cursor>=AGENT_CAP)break
        const cell=AGENT_DESKS[cursor]
        deskAssign.set(o.id,cell)
        desksHtml+=renderAgentDesk(cell,o,null,L)
        placedAgents.push(o)
        cursor++
      }

      // 5) Trailing spare space: put Cooling Booster once if ≥2 cols left and not rendered yet, else compact GPU-full tile
      const tailCols=AGENT_CAP-cursor
      if(!hasBooster&&tailCols>=2&&cursor%AGENT_COLS<=2){
        const r=Math.floor(cursor/AGENT_COLS), c=cursor%AGENT_COLS
        const span=Math.min(AGENT_COLS-c,tailCols)
        const bx=458+c*160, by=260+r*103, bw=span*150+(span-1)*10
        if(!warRect){
          warRect={x:bx,y:by,w:bw,h:92,rows:1}
          desksHtml+=renderFullLoadSquad(warRect,capInfo,busyModels,zh)
        }else{
          desksHtml+=renderBoosterStation(bx,by,bw,92,capInfo,busyModels,zh)
          hasBooster=true
        }
      }else if(cursor<AGENT_CAP){
        desksHtml+=renderAgentDesk(AGENT_DESKS[cursor],null,{
          gpuHot:true,
          summary:zh?('GPU '+capInfo.gpuUtil+'% 满载'):('GPU '+capInfo.gpuUtil+'% Full'),
          sub:zh?'CPU 可加轻量脚本':'CPU fits light bots',
        },L)
      }
    }else{
      for(let i=0;i<AGENT_CAP;i++){
        const o=agentStaff[i]
        if(o){deskAssign.set(o.id,AGENT_DESKS[i]);placedAgents.push(o)}
        const availIdx=i-agentStaff.length
        let meta=null
        if(availIdx>=0){
          if(i===AGENT_CAP-1&&freeAgentCount>0){
            meta={summary:'+'+freeAgentCount+(zh?' 空位':' Open'),sub:capInfo.presetLabel}
          }else if(availIdx<freeAgentCount){
            meta={available:true}
          }
        }
        desksHtml+=renderAgentDesk(AGENT_DESKS[i],o,meta,L)
      }
    }

    // Power beams from every busy GPU model into left-edge Support Squad (never cross cards)
    const extraLinks=[]
    if(gpuHot){
      const firstActive=placedAgents.find(o=>o.state==='busy'||o.state==='waiting')
      const anchorRect=(warRect&&warRect.x<=465)?warRect:(firstActive?deskAssign.get(firstActive.id):null)
      if(anchorRect&&anchorRect.x<=465){
        busyModels.forEach((m,i)=>{
          const mDesk=deskAssign.get(m.id)
          if(!mDesk)return
          const ty=anchorRect.y+Math.min(anchorRect.h-20,Math.max(22,(i+1)*anchorRect.h/(busyModels.length+1)))
          extraLinks.push({srcRect:{x:anchorRect.x,y:ty-14,w:40,h:28},dstRect:mDesk})
        })
      }
    }

    busyModelYs=busyModels.map(m=>deskAssign.get(m.id)).filter(Boolean).map(d=>d.y+d.h/2)
    warHomeY=(warRect&&warRect.x<=465)?(warRect.y+Math.min(warRect.h*0.55,58)):340
    syncCouriers(gpuHot)

    deskLayer.innerHTML=desksHtml
    if(linkLayer)linkLayer.innerHTML=renderPowerLinks(extraLinks)

    const mMeta=svgRoot.querySelector('#zone-model-meta')
    if(mMeta){
      mMeta.setAttribute('fill',capInfo.tight?'#b91c1c':gpuHot?'#c2410c':'#0d7a55')
      mMeta.textContent=gpuHot
        ?(zh?('GPU 算力 '+capInfo.gpuUtil+'% 满载 · 显存剩 '+Math.round(capInfo.gpuAvail)+'G'):('GPU '+capInfo.gpuUtil+'% Full · '+Math.round(capInfo.gpuAvail)+'G VRAM free'))
        :(zh?(modelStaff.length+' 在岗 · 剩 '+Math.round(capInfo.gpuAvail)+'G · 可加 '+freeSmall+' 席'):(modelStaff.length+' loaded · '+Math.round(capInfo.gpuAvail)+'G free · +'+freeSmall))
    }
    const aMeta=svgRoot.querySelector('#zone-agent-meta')
    if(aMeta){
      const aBusy=agentStaff.filter(o=>o.state==='busy'||o.state==='waiting'||o.state==='loading').length
      aMeta.setAttribute('fill',gpuHot?'#c2410c':'#0d7a55')
      aMeta.textContent=gpuHot
        ?(zh?(aBusy+' 位作业 · 算力支援席全开 · '+agentStaff.length+' 在编'):(aBusy+' active · Support Squad online · '+agentStaff.length+' staff'))
        :(zh?(agentStaff.length+' 在岗（'+aBusy+' 忙）· 还可加 +'+freeAgentCount+' 席'):(agentStaff.length+' online ('+aBusy+' active) · +'+freeAgentCount+' open'))
    }

    const catSlot=svgRoot.querySelector('#studio-cat-slot')
    if(catSlot){
      const awake=gpuHot||staff.filter(o=>o.state==='busy'||o.state==='waiting').length>=5
      const key=awake?'1':'0'
      if(catSlot.dataset.awake!==key){
        catSlot.dataset.awake=key
        catSlot.innerHTML=studioCat(563,144,awake)
      }
    }

    const allIds=new Set(staff.map(o=>o.id))
    for(const [id,a] of actors){
      if(!allIds.has(id)){a.el.remove();actors.delete(id);loungeAssign.delete(id)}
    }
    visible=new Set(list.map(o=>o.id))
    const placed=new Set([...modelStaff.slice(0,modelDesks.length),...placedAgents].map(o=>o.id))

    staff.forEach((o,idx)=>{
      if(!placed.has(o.id))return
      if(!actors.has(o.id)){
        const el=document.createElementNS('http://www.w3.org/2000/svg','g')
        el.setAttribute('tabindex','0');el.setAttribute('role','button')
        el.setAttribute('data-seat',o.id)
        el.style.setProperty('--delay',(-(idx*0.43)).toFixed(2)+'s')
        el.innerHTML='<title></title>'+oval(0,0,10.5,2.8,'rgba(15,23,42,.14)')+'<g class="figure"></g><g class="badge"></g>'
        const a={el,o,order:idx,x:0,y:0,route:[],notice:0,wait:clock+12+idx*1.5,state:o.state,figure:el.querySelector('.figure'),badge:el.querySelector('.badge')}
        const tgt=desiredTarget(a)
        a.x=tgt.x;a.y=tgt.y;a.target=tgt
        actorLayer.append(el)
        actors.set(o.id,a)
        settle(a)
      }else{
        const a=actors.get(o.id)
        const was=a.state
        a.o=o;a.state=o.state;a.order=idx
        const becameUrgent=(o.state==='busy'||o.state==='loading'||o.state==='waiting')&&!['busy','loading','waiting'].includes(was)
        const becameIdle=o.state==='idle'&&['busy','loading','waiting'].includes(was)
        if(becameUrgent||becameIdle){
          goTo(a,desiredTarget(a),becameUrgent)
        }else if(o.state!==was){
          settle(a)
        }else{
          const tgt=desiredTarget(a)
          if(!a.route.length&&a.target&&a.target.atDesk&&tgt.atDesk&&(Math.abs(tgt.x-a.x)>2||Math.abs(tgt.y-a.y)>2)){
            a.x=tgt.x;a.y=tgt.y;a.target=tgt;settle(a)
          }
          updateBadge(a)
        }
      }
      const a=actors.get(o.id)
      const show=visible.has(o.id)
      a.el.style.display=show?'':'none'
      a.el.setAttribute('class',(show?'seat ':'')+o.state)
    })

    const sorted=[...actors.values()].sort((x,y)=>x.y-y.y||x.order-y.order)
    sorted.forEach((a,i)=>{if(actorLayer.children[i]!==a.el)actorLayer.insertBefore(a.el,actorLayer.children[i]||null)})

    const emptyEl=parent.querySelector('#noMatch')
    if(staff.length===0){
      emptyEl.hidden=false
      emptyEl.innerHTML=zh
        ?('<div class="onboard-box"><h3>👋 欢迎来到你的 Agent Office！</h3><p>已真实检测到你这台电脑的硬件与内存余量，但暂未发现正在运行的 Ollama / LM Studio / AI Agent。</p><div class="onboard-acts"><button type="button" class="btn-primary" id="quickDemoBtn">🎮 体验 4 套满载硬件演示</button><button type="button" class="btn-secondary" id="quickSummonBtn">⚡ 立刻打卡 1 位测试员工</button></div></div>')
        :('<div class="onboard-box"><h3>👋 Welcome to Your Agent Office!</h3><p>Live hardware & RAM guard are active, and no local LLMs or coding agents are running yet.</p><div class="onboard-acts"><button type="button" class="btn-primary" id="quickDemoBtn">🎮 Try 4 Live Hardware Demos</button><button type="button" class="btn-secondary" id="quickSummonBtn">⚡ Check In a Test Agent</button></div></div>')
    }else{
      emptyEl.hidden=list.length>0
      emptyEl.textContent=filter==='busy'?L.noBusy:L.noMatch
    }

    const spill=list.filter(o=>!actors.has(o.id))
    parent.querySelector('#spill').innerHTML=spill.map(o=>'<button class="item '+o.state+'" data-seat="'+esc(o.id)+'">'+portraitSvg(o)+'<b class="cut">'+esc(displayName(o))+'</b><small class="cut">'+esc(displayDetail(o))+'</small><span class="tag"><i class="dot"></i>'+esc(stateText(o))+'</span></button>').join('')
  }

  return {
    draw:drawRoom,
    syncButtons,
    list(){active=false;motionBtn.hidden=true;seatingBtn.hidden=true}
  }
})()
