// The original full-resolution plates are registered at the foot of the pot.
// Botanical landmarks are measured on 405 x 540 proofs. No petal is cloned.
const names=['bells','mail','sound','wind','sprout','leaf','bud']
export const imageURL=i=>'garden/'+names[i]+'.png'
export const item=i=>'<img class="keepsake" src="specimens/items'+i+'.webp" alt="">'
const $=id=>document.getElementById(id)
const reduced=matchMedia('(prefers-reduced-motion:reduce)')
const canvas=$('plant').querySelector('canvas'),ctx=canvas.getContext('2d')
const cache=new Map(),art=[]
function fetchPlate(i){
 if(!cache.has(i)){
  const img=new Image()
  img.src=imageURL(i)
  cache.set(i,img.decode().then(()=>art[i]=img).catch(e=>{cache.delete(i);throw e}))
 }
 return cache.get(i)
}
const mask=document.createElement('canvas'),part=document.createElement('canvas')
const m=mask.getContext('2d'),piece=part.getContext('2d')
const clamp=x=>Math.min(1,Math.max(0,x))
const smooth=x=>(x=clamp(x),x*x*(3-2*x))
const step=(t,a,b)=>smooth((t-a)/(b-a))
const tau=Math.PI*2
const ends=[1.65,4.25,7.15,10.35]
const blooms=[
 [[117,65,53],[247,104,47],[142,155,48],[255,193,49],[155,238,43],[288,288,51]],
 [[123,77,76],[253,105,62],[137,180,65],[237,202,61],[293,291,58]],
 [[120,97,75],[264,167,65],[157,244,63]],
 [[124,72,70],[252,105,58],[133,162,57],[223,157,32],[265,205,59],[155,237,35],[299,287,48]]
]
// Each blade has a separate curved midrib, two expansion fronts and its own
// emergence time. The controls stay registered to the photographed veins.
const blades=[
 [0, .77, 196,381, 172,226,99,196,26,105, 66],
 [.09,.9,196,381, 218,282,291,206,375,165,42],
 [.27,.94,196,381, 159,288,63,243,45,332,28],
 [.42,.91,196,381,208,330,252,318,270,362,25]
]
const shoots=[
 [0,.5,195,380, 177,290,207,211,188,129,13],
 [.39,.81,188,131,199,2,141,11,121,46,14],
 [.37,.73,188,130,188,88,231,44,244,88,13],
 [.31,.65,188,137,187,118,156,102,145,136,13],
 [.24,.59,196,215,196,180,237,139,249,181,13],
 [.09,.51,214,331,226,195,173,174,156,222,13],
 [.11,.46,211,352,207,233,252,223,278,263,13]
]
function point(p,t){
 const s=1-t
 return [2,3].map(i=>s*s*s*p[i]+3*s*s*t*p[i+2]+3*s*t*t*p[i+4]+t*t*t*p[i+6])
}
function pool(c,x,y,r,color,amount=1,core=.1){
 if(r<.1||amount<=0)return
 c.save();c.globalAlpha*=clamp(amount)
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,color);g.addColorStop(core,color);g.addColorStop(1,'transparent')
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore()
}
function extend(p,v,isBlade=false){
 const u=step(v,p[0],p[1])
 if(!u)return
 const width=p[10],count=32
 m.fillStyle='white'
 m.beginPath()
 for(let i=0;i<=count;i++){
  const a=i/count*u,[x,y]=point(p,a)
  const r=width*(isBlade?.14+.89*Math.sin(Math.PI*(.15+.75*a)):.97)*(.15+.85*step(u-a,0,.36))
  m.moveTo(x+r,y);m.arc(x,y,r,0,tau)
 }
 m.fill()
 const [x,y]=point(p,u)
 pool(m,x,y,width*.38,'white',.86)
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
function canopy(t,i){
 if(t<1.65){
  const soil=m.createLinearGradient(0,337,0,344)
  soil.addColorStop(0,'transparent');soil.addColorStop(1,'white')
  m.fillStyle=soil;m.fillRect(0,334,405,206)
  extend([0,.81,189,368,186,339,196,280,204,303,10],t/1.65)
  extend([.03,.82,189,368,146,301,140,278,109,303,26],t/1.65,true)
  extend([.11,.92,189,368,211,334,263,277,270,318,24],t/1.65,true)
 }else if(t<4.25){
  const v=(t-1.65)/2.6
  for(const b of blades)extend(b,v,true)
  // Keep the full rim and moss continuous as the viewpoint pulls back.
  const base=m.createLinearGradient(0,328,0,356)
  base.addColorStop(0,'transparent');base.addColorStop(1,'white')
  m.save();m.globalAlpha=step(v,0,.32);m.fillStyle=base;m.fillRect(0,328,405,212);m.restore()
  pool(m,193,371,128*step(v,.02,.43),'white',1,.84)
  for(const b of blades){
   const [x,y]=point(b,step(v,b[0],b[1]))
   pool(m,x,y,b[10]*.95*step(v,b[0],b[1]),'white',1,.8)
  }
 }else if(t<7.15){
  const v=(t-4.25)/2.9
  for(const branch of shoots)extend(branch,v)
  ;[[118,68],[249,108],[144,158],[252,201],[154,239],[282,283]].forEach(([x,y],j)=>{
    const branch=shoots[j+1],a=branch[1],u=step(v,a,a+.16)
    const [neckX,neckY]=point(branch,1)
    pool(m,neckX+(x-neckX)*u,neckY+(y-neckY)*u,35*u,'white',1,.85)
  })
 }else{
  const v=(t-7.15)/3.2
  m.fillStyle='rgba(255,255,255,'+step(v,0,.31)+')';m.fillRect(0,374,405,166)
  // The first touch of light climbs up the raceme. Paired lobes open at
  // slightly different speeds, exposing the authentic backlit petal edges.
  const lobes=[6,4,5,7][i],heads=blooms[i]
  for(let j=0;j<heads.length;j++){
   const [x,y,r]=heads[j],u=step(v,.39*j/heads.length,.53+.4*j/heads.length)
   if(!u)continue
   const a=i===0||i===2?-r*.43:0
   pool(m,x,y+a*(1-u),r*.78*u,'white',1,.8)
   for(let k=0;k<lobes;k++){
    const theta=tau*k/lobes+.32*j
    const arc=Math.sin(smooth(u*(1+.12*Math.sin(theta)))*Math.PI/2)
    const reach=r*.57*arc
    pool(m,x+Math.cos(theta)*reach,y+Math.sin(theta)*reach+a*(1-u),r*.61*u,'white',1,.83)
   }
  }
 }
}
function growth(t,i,w){
 const stage=t<ends[0]?0:t<ends[1]?1:t<ends[2]?2:3
 const a=[-1,4,5,6][stage],b=[4,5,6,i][stage]
 if(ends.includes(t)){
  register(ctx,[4,5,6,i][ends.indexOf(t)]);return
 }
 const v=(t-(ends[stage-1]||0))/(ends[stage]-(ends[stage-1]||0))
 surface(m,w);surface(piece,w)
 canopy(t,i)
 // Complete the occluded areas and soft edges after each branch is in place.
 m.fillStyle='rgba(255,255,255,'+step(v,stage===2?.955:.75,1)+')';m.fillRect(0,0,405,540)
 if(a>=0){
  register(ctx,a)
  ctx.globalCompositeOperation='destination-out';ctx.drawImage(mask,0,0,405,540)
  ctx.globalCompositeOperation='lighter'
 }
 register(piece,b)
 piece.globalCompositeOperation='destination-in';piece.drawImage(mask,0,0,405,540)
 piece.globalCompositeOperation='source-over'
 ctx.drawImage(part,0,0,405,540);ctx.globalCompositeOperation='source-over'
}
let plant,age=0,target=0,active=0,rewind=false,playing=false,done,stopped=false,ready=false
let handle=0,then=0,serial=0,pressed=-20000,water=-20000
function wake(){
 if(!ready||stopped||handle)return
 then=performance.now();handle=requestAnimationFrame(frame)
}
function shimmer(t){
 const cool=plant.steps[0]===0
 const light=cool?'#a1dfff':'#ffbd64'
 const flowers=blooms[active]
 ctx.save();ctx.globalCompositeOperation='lighter'
 if(age>=7.15){
  flowers.forEach(([x,y,r],i)=>{
   const d=step(age,7.18+i*.17,8.9+i*.17)
   const pulse=Math.max(0,1-Math.abs(t-i*.24-.29)/.42)
   pool(ctx,x,y,r*1.24,light,d*(.045+pulse*.32))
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
  if(plant.steps[2]===1&&age>8){
   ctx.save();ctx.translate(202+42*Math.sin(t*2),255-61*t);ctx.rotate(.25*Math.sin(4*t))
   ctx.globalAlpha=alpha;ctx.fillStyle='#ffdaa3';ctx.fillRect(-18,-11,36,22)
   ctx.globalCompositeOperation='source-over';ctx.beginPath();ctx.moveTo(-18,-11);ctx.lineTo(0,1);ctx.lineTo(18,-11)
   ctx.strokeStyle='#865d3b';ctx.stroke();ctx.restore()
  }
 }
 ctx.restore()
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
function frame(){
 handle=0
 if(!ready||stopped)return
 const now=performance.now(),dt=(now-then)/1000;then=now
 if(rewind){
  age=Math.max(ends[2],age-5*dt)
  if(age===ends[2]){rewind=false;active=plant.steps[2]??0}
 }else age=Math.min(target,age+dt*(playing?1:1.16))
 const moving=age!==target||rewind
 const w=moving?Math.min(810,Math.max(480,Math.round(canvas.clientWidth*1.6/3)*3)):1086
 surface(ctx,w)
 // A slow optical pullback keeps scale legible as the seedling grows.
 const zoom=1+(matchMedia("(max-aspect-ratio:1/1)").matches?.18:.38)*(1-step(age,1.65,4.18))
 ctx.save();ctx.translate(196,522);ctx.scale(zoom,zoom);ctx.translate(-196,-522)
 growth(age,active,w)
 shimmer((now-pressed)/1000)
 rain(playing||age<7.15&&target===10.35?age-4.2:(now-water)/1000)
 ctx.restore()
 if(playing){
  const msg=age<1.65?'一粒种子，醒了。':age<4.25?'新叶正朝着光舒展。':age<7.15?'枝头慢慢结出了花苞。':'花开了。'
  if($('line').textContent!==msg)$('line').textContent=msg
  if(!moving){playing=false;done?.()}
 }
 if(moving||now-pressed<3050||now-water<1680)handle=requestAnimationFrame(frame)
}
async function prepare(replayAll=false){
 const current=++serial
 ready=false;cancelAnimationFrame(handle);handle=0
 const needed=new Set()
 for(let j=0;j<4;j++){
  if(ends[j]>=age&&ends[j]<=target)needed.add([4,5,6,plant.steps[2]][j])
 }
 if(target>=ends[2])needed.add(6)
 if(rewind)needed.add(active)
 if(replayAll){needed.add(4);needed.add(5);needed.add(6)}
 try{
  await Promise.all([...needed].map(fetchPlate))
  if(current!==serial)return
  ready=true;wake()
  const next=[5,6,0][plant.steps.length]
  if(next!==undefined)fetchPlate(next).catch(()=>{})
 }catch{
  if(current!==serial)return
  $('line').textContent='花房素材还没到齐，请刷新试试。'
  if(playing){playing=false;done?.()}
 }
}
export function show(p,animate=false){
 const other=plant!==p
 plant=p;target=ends[p.steps.length];playing=false;pressed=-20000
 rewind=animate&&!other&&age>ends[2]&&active!==p.steps[2]&&!reduced.matches
 if(!rewind)active=p.steps[2]??0
 if(other||!animate||reduced.matches)age=target
 if(other&&!p.steps.length&&!reduced.matches)age=0
 water=animate&&p.steps.length===2&&!reduced.matches?performance.now():-20000
 $('plant').dataset.light=p.steps.length?(p.steps[0]?'amber':'silver'):'neutral'
 prepare()
}
export function rest(v){
 stopped=v
 if(v){cancelAnimationFrame(handle);handle=0}
 else wake()
}
export function replay(fn){
 rewind=false;active=plant.steps[2];pressed=water=-20000
 if(playing){playing=false;age=target;done?.()}
 else{age=0;playing=true;done=fn}
 prepare(playing)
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
