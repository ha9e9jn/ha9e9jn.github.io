import {renderer,preferred,exposures,sample} from './stock.js?v=silver5'
import {clock,paper,stamp,printAssets} from './film.js?v=silver5'
const $=id=>document.getElementById(id),key='earthward.darkroom.1'
const cabin=$('cabin'),drawer=$('drawer'),viewer=$('viewer'),pan=$('pan'),stop=$('stopper')
const samples=exposures.map(e=>({...sample(e.seconds,'A'),sample:e.label,line:e.line}))
const blank=()=>({roll:[],stage:'idle',sound:true})
function get(){
 try{
  const d=JSON.parse(localStorage.getItem(key))
  if(d&&Array.isArray(d.roll)&&['idle','open','ready','done'].includes(d.stage)&&
     (d.stage==='idle'||Number.isFinite(d.current?.startMs)))return d
 }catch{}
 return blank()
}
let data=get(),audio,dev=0,anim,drag=null,tick=0
function store(){
 try{localStorage.setItem(key,JSON.stringify(data));$('warn').textContent=''}
 catch{$('warn').textContent='当前浏览器无法留存底片，请在离开前保存相片。'}
}
function foley(kind){
 if(!data.sound)return
 try{
  audio??=new AudioContext();if(audio.state==='suspended')audio.resume()
  const t=audio.currentTime,dur=({tick:.032,pop:.12,shut:.115,water:.47,clip:.06})[kind]
  const gain=audio.createGain(),filter=audio.createBiquadFilter(),b=audio.createBuffer(1,Math.ceil(dur*audio.sampleRate),audio.sampleRate)
  const v=b.getChannelData(0)
  for(let j=0;j<v.length;j++)v[j]=(Math.random()*2-1)*(kind==='water'?.44+.36*Math.cos(j/490):1)
  const node=audio.createBufferSource();node.buffer=b;node.connect(filter).connect(gain).connect(audio.destination)
  filter.type='bandpass';filter.Q.value=kind==='pop'?6:2
  filter.frequency.setValueAtTime(({tick:2800,pop:320,shut:850,water:960,clip:2100})[kind],t)
  filter.frequency.exponentialRampToValueAtTime(kind==='pop'?940:180,t+dur)
  gain.gain.setValueAtTime(kind==='tick'?.065:kind==='water'?.31:.57,t);gain.gain.exponentialRampToValueAtTime(.001,t+dur)
  node.start()
 }catch{}
}
function audioUI(){
 $('sound').setAttribute('aria-label',data.sound?'关闭声音':'开启声音')
 $('sound').setAttribute('aria-pressed',String(data.sound))
}
$('sound').onclick=()=>{data.sound=!data.sound;audioUI();store();foley('clip')}
const elapsed=()=>Math.max(0,(Date.now()-data.current.startMs)/1000)
function updateTime(){
 if(data.stage!=='open')return
 const s=elapsed()
 $('timer').textContent=clock(s)
 if(tick!==Math.floor(s)){
  tick=Math.floor(s)
  if(tick>0&&tick<=6&&!document.hidden&&!viewer.open&&!drawer.open)foley('tick')
 }
}
setInterval(updateTime,350)
for(let i=0;i<40;i++){
 const star=document.createElement('i')
 star.style.cssText='left:'+(27+Math.random()*45)+'%;top:'+Math.random()*31+'%;animation-delay:-'+Math.random()*10+'s;animation-duration:'+(1+Math.random()*5)+'s'
 $('stars').append(star)
}
function scene(phase=data.stage){
 cabin.dataset.phase=phase
 stop.disabled=['ready','wash'].includes(phase)
 stop.setAttribute('aria-label',phase==='open'?'盖上镜头盖，结束曝光':phase==='done'?'再拍一张':'取下镜头盖')
 $('chronos').hidden=$('pinhole').hidden=phase!=='open'
 $('sheet').hidden=phase!=='ready'
 $('sheet').style.translate=''
 $('away').textContent='可以关掉网页，明天再来。'
 $('hint').textContent={idle:'取下镜头盖，收一会儿星光。',open:'轻碰针孔，取出相纸',ready:'把相纸拖进显影盘',wash:'用手指轻轻搅动水面',done:'拿起洗好的相片'}[phase]
 pan.disabled=phase==='idle'||phase==='open'
 pan.setAttribute('aria-label',phase==='done'?'查看洗好的相片':phase==='ready'?'把相纸浸入水里':'搅动显影液')
 if(phase==='done')paint(data.current,1)
 audioUI();updateTime()
}
function start(){
 data.current={stock:preferred(),startMs:Date.now(),zone:-new Date().getTimezoneOffset(),seed:Math.floor(Math.random()*4294967296)}
 data.stage='open';tick=0;store();foley('pop');scene()
}
function shutter(){
 if(data.stage==='open'){
  data.current.seconds=elapsed();data.stage='ready';store();foley('shut');scene()
 }else if(['idle','done'].includes(data.stage))start()
}
stop.onclick=$('pinhole').onclick=shutter
function paint(p,opacity){
 const c=$('bath').getContext('2d')
 renderer(p)(c,{...p,width:600,height:400})
 $('bath').style.opacity=opacity
}
function rip(x=.5,y=.5){
 const node=$('ripple')
 node.style.left=(x-.075)*100+'%';node.style.top=(y-.09)*100+'%'
 node.animate([{opacity:.85,transform:'scale(.2)'},{opacity:0,transform:'scale(4.2)'}],{duration:720})
}
function develop(){
 if(data.stage!=='ready'||cabin.dataset.phase==='wash')return
 const p=data.current
 const from=sheet.getBoundingClientRect()
 const print=$('print')
 scene('wash');paint(p,0)
 const to=print.getBoundingClientRect()
 const dx=from.x+from.width/2-to.x-to.width/2,dy=from.y+from.height/2-to.y-to.height/2
 const ms=matchMedia('(prefers-reduced-motion: reduce)').matches?0:Math.min(600,200+Math.hypot(dx,dy)*2)
 if(ms)print.animate([
  {transform:'translate('+dx+'px,'+dy+'px) scale('+from.width/print.offsetWidth+','+from.height/print.offsetHeight+')',filter:'drop-shadow(1px 5px 4px #160b05bb)',opacity:1},
  {transform:'translate('+(dx*.42)+'px,'+(dy*.5)+'px) rotateZ(-3deg) scaleY(1.24)',filter:'drop-shadow(1px 8px 6px #170b05aa)',opacity:1,offset:.55},
  {transform:getComputedStyle(print).transform,filter:getComputedStyle(print).filter,opacity:.86}
 ],{duration:ms,easing:'cubic-bezier(.24,.35,.37,1)'})
 const start=performance.now()+ms
 let landed=false
 dev=0
 function draw(t){
  if(t<start){anim=requestAnimationFrame(draw);return}
  if(!landed){landed=true;foley('water');rip()}
  const u=Math.min(1,Math.max(0,(t-start)/3900+dev))
  $('bath').style.opacity=u*u*(3-2*u)
  if(u<1){anim=requestAnimationFrame(draw);return}
  data.stage='done';data.roll=[p,...data.roll].slice(0,24)
  store();scene();foley('clip')
  if(!drawer.open&&!viewer.open)preview(p)
 }
 anim=requestAnimationFrame(draw)
}
function interact(){
 if(cabin.dataset.phase==='wash'){rip();dev+=.16;return}
 if(data.stage==='ready')develop()
 else if(data.stage==='done')preview(data.current)
 else shutter()
}
pan.onclick=$('hint').onclick=interact
let last=0
pan.onpointermove=e=>{
 if(cabin.dataset.phase!=='wash'||!e.buttons||performance.now()-last<85)return
 const r=pan.getBoundingClientRect()
 rip((e.clientX-r.x)/r.width,(e.clientY-r.y)/r.height)
 dev+=.045;last=performance.now()
}
const sheet=$('sheet')
sheet.onpointerdown=e=>{
 drag={x:e.clientX,y:e.clientY};if(e.pointerId!==undefined)sheet.setPointerCapture(e.pointerId)
}
window.onpointermove=e=>{
 if(drag)sheet.style.translate=(e.clientX-drag.x)+'px '+(e.clientY-drag.y)+'px'
}
window.onpointerup=e=>{
 if(!drag)return
 const r=pan.getBoundingClientRect(),dist=Math.hypot(e.clientX-drag.x,e.clientY-drag.y)
 const down=e.clientY-drag.y
 drag=null
 if(dist<14||down>18||e.clientY>=r.top-12&&e.clientX>=r.left-20&&e.clientX<=r.right+20)develop()
 sheet.style.translate=''
}
window.onpointercancel=()=>{drag=null;sheet.style.translate=''}
sheet.onclick=e=>{if(!e.detail)develop()}
let blobURL,cycle=0
async function preview(p){
 await printAssets
 if(drawer.open)drawer.close()
 const img=paper(p,1800,renderer(p)),uri=img.toDataURL('image/jpeg',.95)
 $('photo').src=uri;$('save').href=uri
 const generation=++cycle
 img.toBlob(blob=>{
   if(!blob||generation!==cycle)return
   if(blobURL)URL.revokeObjectURL(blobURL)
   blobURL=URL.createObjectURL(blob);$('save').href=blobURL
 },'image/jpeg',.95)
 $('save').download='Earthward-'+(p.sample?'study-'+p.seconds:p.startMs)+'-'+(p.stock||'A')+'.jpg'
 $('caption').textContent=(p.sample?'窗边的样片':stamp(p))+'　曝光 '+clock(p.seconds)+'　'+(p.stock||'A')+' 纸'
 $('story').hidden=!p.line
 $('story').textContent=p.line||''
 $('next').textContent=data.stage==='done'?'再拍一张':'回到暗房'
 if(!viewer.open)viewer.showModal()
}
$('next').onclick=()=>{
 viewer.close()
 if(data.stage==='done'){data.stage='idle';delete data.current;store();scene()}
}
const pendingThumbs=new Set()
function stopThumbs(){
 for(const o of pendingThumbs)o.disconnect()
 pendingThumbs.clear()
}
drawer.addEventListener('close',()=>{if(!drawer.open)stopThumbs()})
async function album(){
 await printAssets
 stopThumbs()
 if(viewer.open)viewer.close()
 const list=$('collection');list.replaceChildren()
 function group(text,photos){
  const h=document.createElement('h3');h.textContent=text;list.append(h)
  const row=document.createElement('div');row.className='tiles';list.append(row)
  photos.forEach(p=>{
    const b=document.createElement('button')
    b.setAttribute('aria-label',(p.sample?'样片 '+p.sample:stamp(p))+' 曝光 '+clock(p.seconds))
    b.onclick=()=>preview(p);row.append(b)
    function thumb(){
      if(!b.isConnected||b.childElementCount)return
      b.append(paper(p,450,renderer(p)))
      if(p.sample){
        const label=document.createElement('span')
        label.textContent=p.sample;b.append(label)
      }
    }
    if('IntersectionObserver' in window){
      const observer=new IntersectionObserver(entries=>{
        if(!b.isConnected||entries[0].isIntersecting){observer.disconnect();pendingThumbs.delete(observer);thumb()}
      },{root:drawer,rootMargin:'160px'})
      pendingThumbs.add(observer);observer.observe(b)
    }else thumb()
  })
 }
 group('我的相片',data.roll)
 const note=document.createElement('p')
 note.textContent=data.roll.length?'这台设备的浏览器留存最近 24 张。':'洗好的相片会留在这台设备的浏览器里。'
 list.append(note)
 group('窗边的样片',samples.map(p=>({...p,stock:preferred()})))
 drawer.showModal();drawer.scrollTop=0
}
$('prev').onclick=$('album').onclick=$('samples').onclick=album
document.querySelectorAll('.close').forEach(el=>el.onclick=()=>el.closest('dialog').close())
window.addEventListener('storage',e=>{
 if(e.key===key){cancelAnimationFrame(anim);data=get();scene()}
})
window.addEventListener('pageshow',e=>{if(e.persisted){cancelAnimationFrame(anim);data=get();scene()}})
document.addEventListener('visibilitychange',updateTime)
scene()
