// Original painted plates, shown as still images on one fixed planter.
// Every change between plates is the same gentle crossfade.
const names=['bells','mail','sound','wind','sprout','leaf','bud']
export const imageURL=i=>'garden/'+names[i]+'.png'
export const item=i=>'<img class="keepsake" src="specimens/items'+i+'.webp" alt="">'
const $=id=>document.getElementById(id)
const reduced=matchMedia('(prefers-reduced-motion:reduce)')
const canvas=$('plant').querySelector('canvas'),ctx=canvas.getContext('2d')
const cache=new Map(),art=[],stills=[]
function fetchPlate(i){
 if(!cache.has(i)){
  const img=new Image()
  img.src=imageURL(i)
  cache.set(i,img.decode().then(()=>art[i]=img).catch(e=>{cache.delete(i);throw e}))
 }
 return cache.get(i)
}
const clamp=x=>Math.min(1,Math.max(0,x))
const smooth=x=>(x=clamp(x),x*x*(3-2*x))
const FADE=900,HOLD=1900,tau=Math.PI*2
const blooms=[
 [[117,65,53],[247,104,47],[142,155,48],[255,193,49],[155,238,43],[288,288,51]],
 [[123,77,76],[253,105,62],[137,180,65],[237,202,61],[293,291,58]],
 [[120,97,75],[264,167,65],[157,244,63]],
 [[124,72,70],[252,105,58],[133,162,57],[223,157,32],[265,205,59],[155,237,35],[299,287,48]]
]
function pool(c,x,y,r,color,amount=1,core=.1){
 if(r<.1||amount<=0)return
 c.save();c.globalAlpha*=clamp(amount)
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,color);g.addColorStop(core,color);g.addColorStop(1,'transparent')
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore()
}
// The loose keepsakes stay on the worktop. Use the same unadorned
// copper planter through flowering, including during reverse playback.
function register(c,i){
 if(i<3){
  c.save();c.beginPath();c.rect(0,0,405,381);c.clip()
  c.drawImage(art[i],0,0,405,540);c.restore()
  c.save();c.beginPath();c.rect(0,381,405,159);c.clip()
  c.drawImage(art[6],0,0,405,540);c.restore()
  return
 }
 if(i===4){
  // Registration measured from the two rivets, soil line and copper foot.
  c.drawImage(art[i],86,248,218.7,291.6)
 }else c.drawImage(art[i],0,0,405,540)
}
function surface(c,w){
 if(c.canvas.width!==w){c.canvas.width=w;c.canvas.height=w*4/3}
 c.setTransform(w/405,0,0,w/405,0,0)
 c.clearRect(0,0,405,540)
 c.imageSmoothingQuality='high'
}
function layer(){
 const c=document.createElement('canvas');c.width=1086;c.height=1448
 const g=c.getContext('2d',{willReadFrequently:true})
 surface(g,1086)
 return g
}
let potBack=null,potFront=null
function buildPot(){
 if(potBack)return
 const back=layer(),front=layer()
 back.drawImage(art[6],0,0,405,540)
 const W=1086,H=1448,k=W/405
 const im=back.getImageData(0,0,W,H),d=im.data,src=new Uint8ClampedArray(d)
 const fi=front.createImageData(W,H),f=fi.data
 for(let y=Math.floor(348*k);y<H;y++){
  const yy=y/k
  for(let x=0;x<W;x++){
   const xx=x/k,n=(y*W+x)*4
   // Fill the central stem of the reference pot with its neighboring moss.
   if(xx>=165&&xx<225&&yy<398){
    const a=1-smooth((Math.sqrt(((xx-195)/29)**2+((yy-376)/22)**2)-.72)/.28)
    if(a>0){
     const sx=Math.round((xx+(xx<195?-43:35))*k),s=(y*W+sx)*4
     // Interpolate premultiplied values so transparent pixels leave no dark edge.
     const aa=d[n+3]*(1-a),bb=src[s+3]*a,total=aa+bb
     for(let c=0;c<3;c++)d[n+c]=total?(d[n+c]*aa+src[s+c]*bb)/total:0
     d[n+3]=total
    }
   }
   const frontY=(xx<125||xx>270)?378:385+4*Math.cos((xx-195)/105*Math.PI/2)
   const fa=smooth((yy-frontY)/3)
   if(fa>0){
    for(let c=0;c<3;c++)f[n+c]=src[n+c]
    f[n+3]=src[n+3]*fa
   }
   d[n+3]*=smooth((yy-354)/5)
  }
 }
 d.fill(0,0,Math.floor(348*k)*W*4)
 back.putImageData(im,0,0);front.putImageData(fi,0,0)
 potBack=back.canvas;potFront=front.canvas
}
function still(i){
 if(stills[i])return stills[i]
 buildPot()
 const out=layer()
 out.globalAlpha=1
 out.drawImage(potBack,0,0,405,540)
 const top=layer()
 if(i===4){
  // The sprout is drawn larger. Scale it to the other pots and place its
  // stem at the same point in the soil.
  top.drawImage(art[i],86,264,218.7,291.6)
 }else top.drawImage(art[i],0,0,405,540)
 const g=top.createLinearGradient(0,370,0,383)
 for(let j=0;j<=8;j++)g.addColorStop(j/8,'rgba(0,0,0,'+(1-smooth(j/8))+')')
 top.globalCompositeOperation='destination-in';top.fillStyle=g;top.fillRect(0,0,405,540)
 top.globalCompositeOperation='source-over'
 out.drawImage(top.canvas,0,0,405,540)
 out.drawImage(potFront,0,0,405,540)
 top.canvas.width=top.canvas.height=1
 stills[i]=out.canvas
 return stills[i]
}
function rain(t){
 if(t<=0||t>1.65)return
 const mist=plant.steps[1]===1
 for(let i=0;i<(mist?85:13);i++){
  const v=(t-(i*37%99)/132)/.9
  if(v<=0||v>=1)continue
  const x=80+(i*81%245)+(mist?40:9)*Math.cos(v*2+i),y=106+(i*37%98)+(mist?95*v:165*v*v)
  ctx.save();ctx.globalAlpha=Math.sin(v*Math.PI)
  if(mist)pool(ctx,x,y,2+i%5,'#d1efff',.78)
  else{ctx.fillStyle='#caeafeac';ctx.beginPath();ctx.ellipse(x,y,1.95,3+3*v,0,0,tau);ctx.fill();pool(ctx,x-.7,y-1,2,'white')}
  ctx.restore()
 }
}

let plant,displayed=-1,playing=false,done,stopped=false,ready=false
let handle=0,serial=0,pressed=-20000,water=-20000,fade=null,replayStart=0,replayStep=0
const snapshot=layer()
function shimmer(t){
 const cool=plant.steps[0]===0
 const light=cool?'#a1dfff':'#ffbd64'
 const flowers=blooms[plant.steps[2]??0]||[]
 ctx.save();ctx.globalCompositeOperation='lighter'
 if(displayed===plant.steps[2]&&t>=0&&t<3){
  flowers.forEach(([x,y,r],i)=>{
   const d=1
   const pulse=Math.max(0,1-Math.abs(t-i*.24-.29)/.42)
   pool(ctx,x,y,r*1.24,light,d*pulse*.32)
   if(pulse)pool(ctx,x,y,r*.36,'#ffe9ac',pulse*.38)
  })
 }
 if(t>=0&&t<3){
  const alpha=Math.sin(t*Math.PI/3)
  let seed=plant.seed
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let j=0;j<24;j++){
   const x=79+random()*244+Math.sin(t+j)*t*14,y=340-random()*140-t*(35+35*random())
   pool(ctx,x,y,4,light,alpha*.7);pool(ctx,x,y,1.3,'#fffde5',alpha)
  }
  if(plant.steps[2]===1&&displayed===1){
   ctx.save();ctx.translate(202+42*Math.sin(t*2),255-61*t);ctx.rotate(.25*Math.sin(4*t))
   ctx.globalAlpha=alpha;ctx.fillStyle='#ffdaa3';ctx.fillRect(-18,-11,36,22)
   ctx.globalCompositeOperation='source-over';ctx.beginPath();ctx.moveTo(-18,-11);ctx.lineTo(0,1);ctx.lineTo(18,-11)
   ctx.strokeStyle='#865d3b';ctx.stroke();ctx.restore()
  }
 }
 ctx.restore()
}

function desired(p){return [4,5,6,p.steps[2]??0][p.steps.length]}
function base(now){
 surface(ctx,1086)
 if(displayed<0)return
 if(fade){
  const v=fade.start===null?0:smooth((now-fade.start)/FADE)
  // Additive weights preserve opacity throughout the dissolve.
  ctx.globalCompositeOperation='lighter'
  ctx.globalAlpha=1-v;ctx.drawImage(fade.from,0,0,405,540)
  ctx.globalAlpha=v;ctx.drawImage(still(displayed),0,0,405,540)
  ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'
  if(fade.start!==null&&now-fade.start>=FADE)fade=null
 }else ctx.drawImage(still(displayed),0,0,405,540)
}
function transition(i,animate=true){
 if(i===displayed)return
 const now=performance.now()
 if(animate&&displayed>=0&&!reduced.matches){
  // Capture only the plates, excluding transient touch and watering effects.
  base(now)
  surface(snapshot,1086);snapshot.drawImage(canvas,0,0,405,540)
  fade={from:snapshot.canvas,start:null}
 }else fade=null
 displayed=i
 base(now)
}
function wake(){
 if(!ready||stopped||handle)return
 handle=requestAnimationFrame(frame)
}
const replayLines=['一粒种子，醒了。','新叶正朝着光舒展。','枝头慢慢结出了花苞。','花开了。']
function finishReplay(){playing=false;done?.()}
function frame(now){
 handle=0
 if(!ready||stopped)return
 // rAF timestamps can precede the time recorded during an input event.
 now=performance.now()
 if(playing){
  if(replayStart===null)replayStart=now
  const elapsed=now-replayStart
  const n=Math.min(3,Math.floor(elapsed/HOLD))
  if(n!==replayStep){
   replayStep=n
   transition([4,5,6,plant.steps[2]][n],true)
  }
  const msg=replayLines[replayStep]
  if($('line').textContent!==msg)$('line').textContent=msg
  if(replayStep===3&&(!fade||elapsed>=3*HOLD+FADE)){
   if(fade&&elapsed>=3*HOLD+FADE)fade=null
   if(!fade)finishReplay()
  }
 }
 if(fade&&reduced.matches)fade=null
 if(fade&&fade.start===null)fade.start=now
 base(now)
 shimmer((now-pressed)/1000)
 rain((now-water)/1000)
 if(playing||fade||now-pressed<3050||now-water<1680)wake()
}
async function prepare(animate,startReplay=false){
 const current=++serial
 ready=false;cancelAnimationFrame(handle);handle=0
 const target=desired(plant)
 const needed=new Set([target,6])
 if(startReplay){needed.add(4);needed.add(5)}
 try{
  await Promise.all([...needed].map(fetchPlate))
  if(current!==serial)return
  // Build before changing the visible canvas.
  for(const i of needed)if(i!==6||target===6||startReplay)still(i)
  still(target)
  ready=true
  if(startReplay){
   replayStep=0;replayStart=null
   transition(4,true)
  }else transition(target,animate)
  wake()
  const next=[5,6,0][plant.steps.length]
  if(next!==undefined)fetchPlate(next).catch(()=>{})
 }catch{
  if(current!==serial)return
  $('line').textContent='花房素材还没到齐，请刷新试试。'
  if(playing)finishReplay()
 }
}
export function show(p,animate=false){
 const other=plant!==p
 plant=p;playing=false;pressed=-20000
 water=animate&&p.steps.length===2&&!reduced.matches?performance.now():-20000
 $('plant').dataset.light=p.steps.length?(p.steps[0]?'amber':'silver'):'neutral'
 prepare(!reduced.matches&&(animate||other&&displayed>=0))
}
export function rest(v){
 stopped=v
 if(v){cancelAnimationFrame(handle);handle=0}
 else wake()
}
export function replay(fn){
 pressed=water=-20000
 if(playing){finishReplay();prepare(!reduced.matches)}
 else{playing=true;done=fn;prepare(!reduced.matches,true)}
}
export function touchPlant(){
 if(reduced.matches)return
 pressed=performance.now();wake()
}
let artRequest=0
export async function paintPortrait(i){
 const turn=++artRequest
 const panel=$('art'),c=panel.getContext('2d')
 panel.style.visibility='hidden'
 try{
  await Promise.all([fetchPlate(i),fetchPlate(6)])
  if(turn!==artRequest)return
  surface(c,1086);register(c,i)
  panel.style.visibility='visible'
 }catch{
  if(turn===artRequest)$('artName').textContent='花房素材还没到齐，请重试。'
 }
}
