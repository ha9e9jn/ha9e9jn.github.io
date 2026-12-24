// Flight controls persist across visits to the desk, only in this session.
const controls={
 trim:1,grid:false,reticle:false,scan:false,
 range:1, lamps:false,filter:0,bright:1,beacons:true,charts:false,light:1
}
const entryControls={...controls}
const commands={
 slow:'减推力',fast:'加推力',cruise:'标准巡航',boost:'加速巡航',freeze:'暂停或继续',
 scan:'扫描碎岩',range:'雷达量程',grid:'导航网格',reticle:'航向标记',charts:'航迹投影',
 lamps:'前照灯',filter:'舷窗滤光',bright:'仪表亮度',beacons:'舷灯',light:'舱内照明',
 illumination:'飞船照明',status:'航行状态',reset:'恢复初始',panel:'操控台'
}
const dragPairs={
 slow:['slow','fast','both'],fast:['slow','fast','both'],
 cruise:['slow','fast','both'],boost:['slow','fast','both']
}
const panelGroups=[
 ['推力与巡航',['slow','cruise','fast','boost','freeze']],
 ['观测与显示',['scan','range','grid','reticle','charts','filter','bright','illumination']],
 ['系统',['status','reset']]
]
// Light emitters and touch regions share the same coordinate space.
function lightMap(expanded=false){
 const side=`<path fill="#102a35" stroke="#78b2bc" d="M119 65 98 84 38 120 24 113 22 133 42 149 93 137 101 155 119 157Z"/>
 <path fill="#214756" stroke="#67a9b4" d="M94 95 40 125 48 131 91 120Z"/>
 <path stroke="#5795a6" d="M32 128 44 139 89 127M47 145 51 138 62 135M68 108 78 125M54 116 62 130M31 122 40 125"/>
 <path stroke="#93d4dd" fill="#163543" d="M103 79 91 92 81 128 85 157 98 157 106 119Z"/>
 <path stroke="#528895" d="m98 97-8 25v28m-6-18 13 1m-12 5 11 1m-11 4 11 1"/>
 <path stroke="#bdffff" stroke-width="2.4" d="M86 157h11"/>
 <path fill="#0b1d26" d="M119 59 103 81 97 119 109 154 119 146Z"/>
 <path stroke="#477c90" d="M102 97 99 118 109 144M107 78l-4 31 9 14"/>`
 const node=(cmd,spot,label)=>'<button type="button" class="lightNode '+spot+'" data-command="'+cmd+'" aria-label="'+label+'"><i></i></button>'
 return `<div class="optics" role="group" aria-label="飞船灯位">
 <div class="hull">
 <svg viewBox="0 0 240 190" aria-hidden="true" stroke-width="1.1" stroke="#89cad3">
  <g stroke="#80d9ed" opacity=".26">
   <circle cx="120" cy="99" r="72" stroke-dasharray="2 6"/>
   <path d="M50 64A78 78 0 0 1 92 26M148 26A78 78 0 0 1 190 64M54 140A78 78 0 0 0 186 140"/>
   <path d="M4 99h232M120 7v178" stroke-dasharray="2 7"/>
   <path d="M14 93v12m212-12v12m-153 62 6-9m88 9-6-9M49 61l9 6m133-6-9 6"/>
  </g>
  <g>${side}</g><g transform="translate(240 0) scale(-1 1)">${side}</g>
  <path fill="#193a47" stroke="#b9e9ed" d="M120 28Q104 58 106 97L109 132 114 158H126L131 132 134 97Q136 58 120 28Z"/>
  <path fill="#091e2a" stroke="#518699" d="M120 46Q109 73 111 100L116 139H124L129 100Q131 73 120 46Z"/>
  <path stroke="#92cad5" d="M120 48v27m-5 45h10m-9 5h8m-8 5h8m-8 16h8m-8 5h8"/>
  <path stroke="#a8e4e9" d="m104 88-4-6 2-18 6 2m28 22 4-6-2-18-6 2"/>
  <g stroke="#a7f2ff" class="beam">
   <path d="M116 29 97 1h46l-19 28Z" fill="#85deff" stroke="none" opacity=".2"/>
   <path d="M117 26 106 2M123 26 134 2M120 25V1"/>
  </g>
 </svg>
 ${node('lamps','bow','前照灯')}${node('light','core','舱内照明')}
 ${node('beacons','port','舷灯')}${node('beacons','starboard','舷灯（两侧联动）')}
 </div>
 ${expanded?'':'<button type="button" class="lightZoom" aria-label="飞船照明" data-command="illumination"></button>'}
 </div>`
}
function lightPanel(){
 return '<div class="bar"><h2>飞船照明</h2><button type="button" class="circle" data-do="close" aria-label="关闭">×</button></div>'+
 lightMap(true)+'<div class="lampLegend"><span>船首 <b>前照灯</b></span><span>中央 <b>舱内照明</b></span><span>两侧 <b>舷灯</b></span></div><output class="readout" aria-live="polite">轻触船体上的光点</output>'
}
// The visible devices ARE the controls. No coordinate overlays or invisible buttons.
function helm(){
 const key=(id,label,classes='')=>'<button type="button" class="hardware '+classes+'" data-command="'+id+'" aria-label="'+commands[id]+'">'+label+'</button>'
 return '<div class="deckFace" id="helmDeck" inert>'+
  '<div class="bay tracking">'+
   '<button type="button" class="scope" aria-label="扫描碎岩" data-command="scan"><canvas width="540" height="360" aria-hidden="true"></canvas>'+
    '<span class="sensing"><span class="sensorTitle">前向感知</span><span id="scopeCount">轻触扫描</span></span></button>'+
   key('range','量程 <b id="rangeValue">×1</b>','rangeKey')+'</div>'+
  '<div class="bay primary"><button type="button" class="instruments" data-do="window" aria-label="航行状态"><canvas aria-hidden="true"></canvas></button></div>'+
  '<div class="bay thrustBank">'+lightMap()+
    '<div class="leverBank"><div class="leverHead"><span>推力</span><b id="thrustSetting">100%</b></div>'+
    '<div class="runner"><input id="engine" type="range" aria-label="设定推力" min="0" max="350" step="5" value="100"></div>'+
    '<div class="throttleKeys">'+key('cruise','巡航')+key('boost','加速')+'</div></div></div>'+
  '<div class="flightBar">'+key('panel','操控','panelKey')+key('freeze','暂停','holdKey')+'</div></div>'+
  '<output class="confirm" aria-live="polite"></output>'
}
function syncDeck(mode){
 const dial=document.querySelector('#engine')
 if(!dial)return
 const value=mode?Math.round(controls.trim*(mode===2?260:100)):0
 if(Number(dial.value)!==value)dial.value=value
 dial.setAttribute('aria-valuetext',value+'%')
 dial.parentNode.style.setProperty('--fill',value/3.5+'%')
 document.querySelector('#thrustSetting').textContent=value+'%'
 document.querySelector('#rangeValue').textContent='×'+controls.range
 document.querySelector('.holdKey').textContent=mode?'暂停':'继续'
 for(const name of ['freeze','cruise','boost']){
   const on=name==='freeze'?!mode:value===(name==='boost'?260:100)
   document.querySelectorAll('[data-command="'+name+'"]').forEach(el=>el.setAttribute('aria-pressed',String(on)))
 }
}
function createScope(){
 const canvas=document.querySelector('.scope canvas'),ctx=canvas.getContext('2d')
 const count=document.querySelector('#scopeCount')
 ctx.translate(270,180)
 const tau=Math.PI*2
 const ring=(r,angle,tilt,alpha,width=1.5,offset=0,span=tau)=>{
   ctx.beginPath()
   ctx.ellipse(0,0,r,r*tilt,angle,offset,offset+span)
   ctx.strokeStyle='rgba(123,219,225,'+alpha+')'
   ctx.lineWidth=width
   ctx.stroke()
 }
 const glow=ctx.createRadialGradient(0,0,0,0,0,238)
 glow.addColorStop(0,'#4ac6da33')
 glow.addColorStop(.55,'#238ca111')
 glow.addColorStop(1,'#176b8e00')
 return (t,points)=>{
   ctx.clearRect(-270,-180,540,360)
   ctx.fillStyle=glow
   ctx.fillRect(-270,-180,540,360)
   const active=controls.scan
   const phase=t*(active?.8:.14)
   ctx.save()
   ctx.rotate(-.16)
   for(let n=1;n<=5;n++)ring(46*n,0,.48,.16+n*.033)
   for(let n=0;n<120;n++){
     const a=n*tau/120
     const r=n%10?226:214
     ctx.beginPath()
     ctx.moveTo(Math.cos(a)*r,Math.sin(a)*r*.48)
     ctx.lineTo(Math.cos(a)*232,Math.sin(a)*232*.48)
     ctx.strokeStyle=n%10?'#7ab9c680':'#c0fafb'
     ctx.lineWidth=n%10?1.4:2.2
     ctx.stroke()
   }
   ctx.setLineDash([3,7])
   ring(198,.64,.42,.53)
   ring(198,-.64,.42,.53)
   ctx.setLineDash([])
   ring(230,0,.48,.95,3,phase,1.1)
   ring(198,.64,.42,.85,2,-phase,.8)
   ring(198,-.64,.42,.85,2,phase+Math.PI,.8)
   ctx.scale(1,.48)
   if(active){
     const r=230*((t*.56)%1)
     ring(r,0,1,1-r/230,3)
   }
   ctx.restore()
   ctx.shadowColor='#95f8f9';ctx.shadowBlur=16
   ctx.fillStyle='#d1fbff';ctx.beginPath();ctx.arc(0,0,6,0,tau);ctx.fill()
   ctx.shadowBlur=0
   ring(16,0,1,.78,2)
   for(const p of points){
     const x=p.x*204,y=p.y*108
     const plane=(.5-p.z)*132-.16*x
     ctx.beginPath();ctx.moveTo(x,plane);ctx.lineTo(x,y)
     ctx.strokeStyle='#f0bf8680';ctx.lineWidth=2;ctx.stroke()
     ctx.fillStyle='#f6bb74';ctx.beginPath();ctx.ellipse(x,plane,5,2.5,-.16,0,tau);ctx.fill()
     ctx.shadowColor='#ffa85c';ctx.shadowBlur=12
     ctx.fillStyle='#ffdaa0';ctx.beginPath();ctx.arc(x,y,6,0,tau);ctx.fill()
     ctx.shadowBlur=0
   }
   const text=active?points.length+' 个目标':'轻触扫描'
   if(count.textContent!==text)count.textContent=text
 }
}
function panelHTML(){
 return '<div class="bar"><h2>操控台</h2><button type="button" class="circle" data-do="close" aria-label="关闭">×</button></div><div class="virtualGroups">'+panelGroups.map(([title,ids])=>'<section class="vGroup"><h3>'+title+'</h3><div class="virtual">'+ids.map(k=>'<button type="button" data-command="'+k+'"'+(k==='reset'?' class="danger"':'')+'>'+commands[k]+'</button>').join('')+'</div></section>').join('')+'</div><output class="readout" aria-live="polite"></output>'
}
const compactMap=matchMedia('(max-width:760px),(max-aspect-ratio:22/25)')
function mapScale(){
 const diagram=document.querySelector('.thrustBank .hull')
 if(diagram)diagram.inert=compactMap.matches
}
compactMap.addEventListener('change',mapScale)
function refreshHelm(){
 mapScale()
 const vessel=document.querySelector('.bridge')
 if(!vessel)return
 vessel.style.setProperty('--light',controls.light)
 vessel.style.setProperty('--bright',controls.bright)
 document.querySelectorAll('.optics').forEach(map=>{
   map.style.setProperty('--core',controls.light)
   map.classList.toggle('forwardOn',controls.lamps)
   map.querySelector('.core').setAttribute('aria-label','舱内照明 · '+Math.round(controls.light*100)+'%')
 })
 document.querySelectorAll('[data-command]').forEach(b=>{
   const id=b.dataset.command
   if(typeof controls[id]==='boolean'){
     const on=controls[id]
     b.setAttribute('aria-pressed',String(on))
     b.classList.toggle('engaged',on)
   }
 })
}
function updateHelm(id,mode){
 const v=controls
 let info='',next=mode
 const cycle=(k,list)=>v[k]=list[(list.indexOf(v[k])+1)%list.length]
 switch(id){
 case 'throttle':{
    const value=+document.querySelector('#engine').value
    next=!value?0:value>=200?2:1
    v.trim=next?value/(next===2?260:100):1
    info='推力 '+value+'%';break}
 case 'slow':case 'fast':{
    const n=mode===0?0:v.trim*(mode===2?2.6:1)
    const speed=Math.max(0,Math.min(350,Math.round(n*100)+(id==='slow'?-25:25)))/100
    next=!speed?0:speed>=2?2:1;v.trim=speed?speed/(next===2?2.6:1):1;info='推力 '+Math.round(speed*100)+'%';break}
 case 'boost':case 'cruise':
    next=id==='boost'?2:1;v.trim=1;info=id==='boost'?'推力 260%':'推力 100%';break
 case 'freeze':
    next=mode?0:1;v.trim=1;info=next?'继续巡航':'画面暂停';break
 case 'range':info='雷达量程 ×'+cycle('range',[1,2,4]);v.scan=true;break
 case 'filter':info=['原色','冷光','琥珀'][cycle('filter',[0,1,2])];break
 case 'bright':case 'light':info=Math.round(cycle(id,[1,.6,1.25])*100)+'%';break
 case 'reset':
    Object.assign(v,entryControls)
    next=matchMedia('(prefers-reduced-motion:reduce)').matches?0:1
    info='已回默认巡航';break
 default:if(typeof v[id]==='boolean')v[id]=!v[id]
 }
 if(typeof v[id]==='boolean')info=v[id]?'已开启':'已关闭'
 refreshHelm()
 syncDeck(next)
 return [next,id==='throttle'?info:commands[id]+(info?' · '+info:'')]
}
// Keep one pointer handler for both tap cancellation and drag steps.
function bindHelm(perform,displayCue){
 let active=null,skip=null
 const SLOP=12, STEP=24
 const release=()=>{
   active?.el.classList.remove('pressing','dragging')
   active=null
 }
 document.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0)return
   skip=null
   const el=e.target.closest('.hardware,.scope,.lightNode,.lightZoom')
   if(!el)return
   release()
   const cmd=el.dataset.command
   active={el,id:e.pointerId,cmd,x:e.clientX,y:e.clientY,axis:null,cancel:false,drag:false}
   el.setPointerCapture(e.pointerId)
   el.classList.add('pressing')
   displayCue(commands[cmd])
 })
 function advance(e){
   const a=active
   if(!a||a.id!==e.pointerId||a.cancel)return
   const dx=e.clientX-a.x,dy=a.y-e.clientY,pair=dragPairs[a.cmd]
   if(pair){
     if(!a.axis&&Math.max(Math.abs(dx),Math.abs(dy))>=STEP){
       // Accept either the existing vertical lever or horizontal dial for thrust.
       a.axis=pair[2]==='both'?(Math.abs(dx)>Math.abs(dy)?'x':'y'):pair[2]
     }
     if(a.axis){
       const delta=a.axis==='x'?dx:dy,steps=Math.trunc(delta/STEP)
       if(!steps)return
       a.drag=true;a.el.classList.add('dragging')
       for(let i=0;i<Math.min(Math.abs(steps),14);i++)perform(pair[steps>0?1:0])
       if(a.axis==='x')a.x+=steps*STEP
       else a.y-=steps*STEP
     }
   }else{
     const r=a.el.getBoundingClientRect()
     if(Math.hypot(dx,dy)>SLOP||e.clientX<r.left-4||e.clientX>r.right+4||e.clientY<r.top-4||e.clientY>r.bottom+4){
       a.cancel=true;a.el.classList.remove('pressing');displayCue('',0)
     }
   }
 }
 document.addEventListener('pointermove',advance)
 document.addEventListener('pointerup',e=>{
   if(active?.id!==e.pointerId)return
   advance(e)
   if(active.drag||active.cancel||Math.hypot(e.clientX-active.x,e.clientY-active.y)>SLOP)skip=active.el
   release()
 })
 for(const type of ['lostpointercapture','pointercancel'])document.addEventListener(type,e=>{
   if(active?.id===e.pointerId){skip=active.el;release()}
 })
 document.addEventListener('click',e=>{
   if(skip&&e.detail&&skip.contains(e.target)){
     skip=null;e.preventDefault();e.stopImmediatePropagation()
   }
 },true)
}
