// 植物培养室 · 手绘插画连续生长版
// 整株植物（胚芽、子叶、叶片、主茎、分枝、花苞与四种花）全部以矢量插画实时绘制，
// 每一部分都从土壤或已有茎节上连续长出，没有贴图拼接，也没有凭空淡入。
// 花盆保留原画铜盆，土壤前后分层，让茎基真正从苔藓与泥土里破土而出。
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

const clamp=x=>Math.min(1,Math.max(0,x))
const smooth=x=>(x=clamp(x),x*x*(3-2*x))
const easeOut=x=>(x=clamp(x),1-(1-x)*(1-x)*(1-x))
const step=(t,a,b)=>smooth((t-a)/(b-a))
const stepOut=(t,a,b)=>easeOut((t-a)/(b-a))
const lerp=(a,b,t)=>a+(b-a)*t
const lerpPt=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)]
const tau=Math.PI*2
const ends=[1.65,4.25,7.15,10.35]

// 轻碰时的柔光坐标（405x540 坐标系，与各花位置对齐）
const blooms=[
 [[120,66,52],[252,102,48],[144,154,48],[254,193,48],[154,238,44],[288,284,50]],
 [[120,66,68],[252,102,60],[144,154,62],[254,193,58],[288,284,56]],
 [[120,66,70],[254,193,64],[154,238,62]],
 [[120,66,64],[252,102,54],[144,154,54],[254,193,56],[154,238,44],[288,284,50],[214,154,34]]
]

// ---------- 贝塞尔曲线工具 ----------
function bez(p,t){
 const s=1-t
 return [
  s*s*s*p[0]+3*s*s*t*p[2]+3*s*t*t*p[4]+t*t*t*p[6],
  s*s*s*p[1]+3*s*s*t*p[3]+3*s*t*t*p[5]+t*t*t*p[7]
 ]
}
function bezD(p,t){
 const s=1-t
 return [
  3*s*s*(p[2]-p[0])+6*s*t*(p[4]-p[2])+3*t*t*(p[6]-p[4]),
  3*s*s*(p[3]-p[1])+6*s*t*(p[5]-p[3])+3*t*t*(p[7]-p[5])
 ]
}
function bezSplit(p,t){
 const L=(a,b)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)]
 const P=[p[0],p[1]],A=[p[2],p[3]],B=[p[4],p[5]],C=[p[6],p[7]]
 const ab=L(P,A),bc=L(A,B),cd=L(B,C),abc=L(ab,bc),bcd=L(bc,cd),m=L(abc,bcd)
 return [[P[0],P[1],ab[0],ab[1],abc[0],abc[1],m[0],m[1]],[m[0],m[1],bcd[0],bcd[1],cd[0],cd[1],C[0],C[1]]]
}
const bezAt=(p,t)=>t<=0?[p[0],p[1],p[0],p[1],p[0],p[1],p[0],p[1]]:t>=1?p:bezSplit(p,t)[0]

function pool(c,x,y,r,color,amount=1,core=.12){
 if(r<.1||amount<=0)return
 c.save();c.globalAlpha*=clamp(amount)
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,color);g.addColorStop(core,color);g.addColorStop(1,'transparent')
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore()
}

// ---------- 花盆前后分层（仅取 bud.png 的静态铜盆与苔藓） ----------
let potBack=null,potFront=null
function buildPot(){
 if(potBack||!art[6])return
 const src=art[6],W=src.naturalWidth,H=src.naturalHeight
 const bc=document.createElement('canvas');bc.width=W;bc.height=H
 const bg=bc.getContext('2d',{willReadFrequently:true})
 bg.drawImage(src,0,0)
 const im=bg.getImageData(0,0,W,H),d=im.data
 for(let y=0;y<976;y++)for(let x=0;x<W;x++)d[(y*W+x)*4+3]=0
 // 用两侧自然苔藓与泥土柔和修补中央茎基
 for(let y=972;y<1058;y++){
  const fy=Math.min(1,(y-972)/10,(1057-y)/10)
  for(let x=430;x<626;x++){
   const fx=Math.min(1,(x-430)/18,(625-x)/18)
   const a=clamp(Math.min(fx,fy))
   const srcX=x<528?328+(x-430)*0.95:628+(x-528)*0.9
   const sx=Math.max(290,Math.min(730,Math.round(srcX)))
   const sy=Math.min(1062,y+(y<1005?12:0))
   const i=(y*W+x)*4,j=(sy*W+sx)*4
   for(let k=0;k<4;k++)d[i+k]=d[i+k]*(1-a)+d[j+k]*a
  }
 }
 for(let y=970;y<1045;y++){
  for(let x=0;x<280;x++)d[(y*W+x)*4+3]=0
  for(let x=775;x<W;x++)d[(y*W+x)*4+3]=0
 }
 bg.putImageData(im,0,0)
 potBack=bc

 const fc=document.createElement('canvas');fc.width=W;fc.height=H
 const fg=fc.getContext('2d')
 fg.save()
 fg.beginPath()
 fg.moveTo(0,1045)
 fg.bezierCurveTo(260,1042,390,1026,475,1030)
 fg.bezierCurveTo(505,1032,545,1032,575,1029)
 fg.bezierCurveTo(660,1024,800,1040,W,1045)
 fg.lineTo(W,H);fg.lineTo(0,H);fg.closePath()
 fg.clip()
 fg.drawImage(potBack,0,0)
 fg.restore()
 potFront=fc
}

// ---------- 插画笔触：茎干 ----------
function drawStem(c,p,g,w0,w1,warm){
 if(g<=.002)return
 const seg=bezAt(p,g),N=28
 const left=[],right=[],mid=[]
 for(let i=0;i<=N;i++){
  const u=i/N,[x,y]=bez(seg,u),d=bezD(seg,u),l=Math.hypot(d[0],d[1])||1
  const nx=-d[1]/l,ny=d[0]/l
  const tipTaper=g<1?lerp(1,0.52,step(u,0.8,1)):1
  const w=lerp(w0,w1,u*g)*0.5*tipTaper
  const wob=Math.sin(u*10+w0)*0.45
  left.push([x+nx*(w+wob),y+ny*(w+wob)])
  right.push([x-nx*(w-wob),y-ny*(w-wob)])
  mid.push([x,y])
 }
 c.beginPath()
 c.moveTo(left[0][0],left[0][1])
 for(let i=1;i<=N;i++)c.lineTo(left[i][0],left[i][1])
 const tip=mid[N],tipR=Math.max(1.4,w1*0.42)
 c.arc(tip[0],tip[1],tipR,0,tau)
 for(let i=N;i>=0;i--)c.lineTo(right[i][0],right[i][1])
 c.closePath()
 const grad=c.createLinearGradient(left[0][0],left[0][1],right[0][0],right[0][1])
 grad.addColorStop(0,'#2c3e12')
 grad.addColorStop(.38,'#546d1e')
 grad.addColorStop(.78,warm?'#839630':'#708e36')
 grad.addColorStop(1,warm?'#bdb956':'#9ac27a')
 c.fillStyle=grad;c.fill()

 c.beginPath()
 c.moveTo(left[0][0],left[0][1])
 for(let i=1;i<=N;i++)c.lineTo(left[i][0],left[i][1])
 c.strokeStyle='rgba(22,32,8,.42)';c.lineWidth=1.4;c.stroke()

 c.beginPath()
 for(let i=0;i<=N;i++){
  const px=lerp(mid[i][0],right[i][0],.46),py=lerp(mid[i][1],right[i][1],.46)
  i?c.lineTo(px,py):c.moveTo(px,py)
 }
 c.strokeStyle=warm?'rgba(236,220,126,.38)':'rgba(196,234,205,.34)'
 c.lineWidth=Math.max(1.1,w0*.15);c.lineCap='round';c.stroke()
}

// ---------- 插画笔触：优雅S形舒展叶片（从基部沿叶轴长出） ----------
function drawLeaf(c,curve,g,maxW,warm,opt={}){
 if(g<=.002)return
 const lenG=stepOut(g,0,.86)
 const widG=0.14+0.86*step(g,.10,1)
 const seg=bezAt(curve,lenG)
 const N=34
 const L=[],R=[],M=[]
 const flip=opt.flip?1:-1
 const skew=opt.skew||0
 const tipCurl=opt.tipCurl||0
 for(let i=0;i<=N;i++){
  const u=i/N,[bx,by]=bez(seg,u),d=bezD(seg,u),l=Math.hypot(d[0],d[1])||1
  const nx=-d[1]/l,ny=d[0]/l
  // 叶尖柔美外挑的S形波浪偏移
  const sWave=tipCurl*Math.pow(u,2.4)*Math.sin(u*Math.PI*0.92)*widG
  const x=bx+nx*sWave,y=by+ny*sWave
  // 丰润的兰叶轮廓：基部收拢、中腹饱满、叶尖纤细收尖
  const env=Math.pow(Math.sin(Math.pow(u,0.74)*Math.PI),0.80)
  const baseNeck=lerp(0.16,1,step(u,0,.16))
  const wave=1+0.05*Math.sin(u*8.5+(opt.seed||0))
  const w=maxW*widG*Math.max(0.015,env*baseNeck)*wave
  const wL=w*(0.52+skew*0.20),wR=w*(0.48-skew*0.20)
  L.push([x+nx*wL,y+ny*wL])
  R.push([x-nx*wR,y-ny*wR])
  M.push([x,y])
 }
 const p0=M[0],p1=M[N]
 c.save()
 c.beginPath()
 c.moveTo(p0[0],p0[1])
 for(let i=1;i<=N;i++)c.lineTo(L[i][0],L[i][1])
 c.lineTo(p1[0],p1[1])
 for(let i=N-1;i>=1;i--)c.lineTo(R[i][0],R[i][1])
 c.closePath()
 const grad=c.createLinearGradient(p0[0],p0[1],p1[0],p1[1])
 if(opt.cot){
  grad.addColorStop(0,'#49651a')
  grad.addColorStop(.52,'#708d26')
  grad.addColorStop(1,warm?'#cca944':'#9dc26a')
 }else{
  grad.addColorStop(0,'#2f4712')
  grad.addColorStop(.42,'#46621a')
  grad.addColorStop(.78,warm?'#6e7d22':'#54752c')
  grad.addColorStop(1,warm?'#c29f42':'#89b476')
 }
 c.fillStyle=grad;c.fill()

 // 半面受光叠色 + 叶背暗面层次
 c.save();c.clip()
 c.beginPath()
 c.moveTo(p0[0],p0[1])
 const litSide=flip>0?L:R,darkSide=flip>0?R:L
 for(let i=1;i<=N;i++)c.lineTo(litSide[i][0],litSide[i][1])
 c.lineTo(p1[0],p1[1])
 for(let i=N-1;i>=1;i--)c.lineTo(M[i][0],M[i][1])
 c.closePath()
 const hl=c.createLinearGradient(p0[0],p0[1],p1[0],p1[1])
 hl.addColorStop(0,'rgba(255,255,255,0)')
 hl.addColorStop(.48,warm?'rgba(238,196,88,.24)':'rgba(176,226,216,.18)')
 hl.addColorStop(1,warm?'rgba(255,218,120,.40)':'rgba(205,240,255,.32)')
 c.fillStyle=hl;c.fill()

 // 暗面微压深，增强手绘厚涂立体感
 c.beginPath()
 c.moveTo(p0[0],p0[1])
 for(let i=1;i<=N;i++)c.lineTo(darkSide[i][0],darkSide[i][1])
 c.lineTo(p1[0],p1[1])
 for(let i=N-1;i>=1;i--)c.lineTo(M[i][0],M[i][1])
 c.closePath()
 c.fillStyle='rgba(12,24,6,.20)';c.fill()

 // 细柔平行弧脉
 const vCount=opt.cot?4:7
 c.strokeStyle=warm?'rgba(222,226,134,.22)':'rgba(182,228,198,.19)'
 c.lineWidth=1.25
 for(let k=1;k<=vCount;k++){
  const idx=Math.round((k/(vCount+1.2))*N)
  const idx2=Math.min(N,idx+Math.round(N*0.18))
  if(idx<2||idx2>=N)continue
  c.beginPath()
  c.moveTo(M[idx][0],M[idx][1])
  c.quadraticCurveTo(lerp(M[idx][0],L[idx2][0],.55),lerp(M[idx][1],L[idx2][1],.55),lerp(M[idx2][0],L[idx2][0],.84),lerp(M[idx2][1],L[idx2][1],.84))
  c.moveTo(M[idx][0],M[idx][1])
  c.quadraticCurveTo(lerp(M[idx][0],R[idx2][0],.55),lerp(M[idx][1],R[idx2][1],.55),lerp(M[idx2][0],R[idx2][0],.84),lerp(M[idx2][1],R[idx2][1],.84))
  c.stroke()
 }
 c.restore()

 // 主叶脉
 c.beginPath()
 c.moveTo(p0[0],p0[1])
 for(let i=1;i<=N;i++)c.lineTo(M[i][0],M[i][1])
 c.strokeStyle=warm?'rgba(218,224,122,.48)':'rgba(184,228,182,.44)'
 c.lineWidth=Math.max(1.2,maxW*0.04*widG);c.lineCap='round';c.stroke()

 // 叶缘轮廓
 c.beginPath()
 c.moveTo(p0[0],p0[1])
 for(let i=1;i<=N;i++)c.lineTo(L[i][0],L[i][1])
 c.lineTo(p1[0],p1[1])
 for(let i=N-1;i>=1;i--)c.lineTo(R[i][0],R[i][1])
 c.closePath()
 c.strokeStyle='rgba(18,28,8,.42)';c.lineWidth=1.6;c.stroke()

 // 露珠
 if(opt.dew&&g>0.65){
  const dg=step(g,0.65,0.95)
  opt.dew.forEach(([u,side,rad])=>{
   const i=Math.min(N-1,Math.max(1,Math.round(u*N)))
   const pt=side>0?lerpPt(M[i],L[i],.6):lerpPt(M[i],R[i],.6)
   const rr=rad*dg
   if(rr<0.8)return
   c.save()
   const dg2=c.createRadialGradient(pt[0]-rr*.3,pt[1]-rr*.35,rr*.1,pt[0],pt[1],rr)
   dg2.addColorStop(0,'rgba(255,255,255,.92)')
   dg2.addColorStop(.55,'rgba(205,236,248,.48)')
   dg2.addColorStop(1,'rgba(60,96,72,.35)')
   c.fillStyle=dg2;c.beginPath();c.ellipse(pt[0],pt[1],rr*1.12,rr*0.86,0,0,tau);c.fill()
   c.restore()
  })
 }
 c.restore()
}

// ---------- 幼苗卷曲嫩芽 ----------
function drawFiddlehead(c,base,g,uncurl,warm,sway){
 if(g<=.002||uncurl>=.99)return
 const shrink=1-step(uncurl,0.42,1)
 const h=118*stepOut(g,0,1)*shrink
 if(h<2)return
 c.save()
 c.translate(base[0],base[1])
 c.rotate(sway)
 const segs=24,pts=[]
 const curlTurns=lerp(1.4,0.2,uncurl)
 for(let i=0;i<=segs;i++){
  const u=i/segs
  if(u<0.58){
   const k=u/0.58
   pts.push([Math.sin(k*1.15)*11*shrink,-k*h])
  }else{
   const k=(u-0.58)/0.42
   const ang=-Math.PI/2+k*curlTurns*Math.PI*1.65
   const r=lerp(24,5,k)*shrink
   pts.push([33*shrink+Math.cos(ang)*r,-h+18*shrink+Math.sin(ang)*r])
  }
 }
 c.beginPath()
 pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]))
 c.strokeStyle=warm?'#a8b848':'#88b552'
 c.lineWidth=Math.max(2,11*shrink);c.lineCap='round';c.lineJoin='round';c.stroke()
 c.strokeStyle=warm?'rgba(242,232,145,.55)':'rgba(202,240,192,.5)'
 c.lineWidth=Math.max(1,4*shrink);c.stroke()
 c.restore()
}

// ---------- 花萼 ----------
function drawCalyx(c,s,tint='#5f7a24'){
 c.save()
 c.fillStyle=tint
 c.beginPath()
 c.moveTo(-11*s,-3*s)
 c.quadraticCurveTo(-15*s,12*s,-7*s,22*s)
 c.quadraticCurveTo(0,14*s,7*s,22*s)
 c.quadraticCurveTo(15*s,12*s,11*s,-3*s)
 c.quadraticCurveTo(0,-7*s,-11*s,-3*s)
 c.closePath();c.fill()
 c.strokeStyle='rgba(26,38,10,.45)';c.lineWidth=1.3;c.stroke()
 c.restore()
}

// ---------- 花苞 ----------
function drawBud(c,s,open,tint,warm){
 if(s<=.005)return
 const closed=1-open
 if(closed<=.005)return
 c.save()
 const rX=lerp(28,34,open)*s
 const rY=lerp(76,68,open)*s
 pool(c,0,rY*.58,rY*.88,tint==='red'?'rgba(255,140,86,.35)':'rgba(255,212,102,.34)',closed*.85)
 const g=c.createLinearGradient(0,6*s,0,rY)
 if(tint==='red'){
  g.addColorStop(0,'#6e7b28')
  g.addColorStop(.30,'#b84434')
  g.addColorStop(.76,'#e06a44')
  g.addColorStop(1,'#f8c06e')
 }else{
  g.addColorStop(0,'#6f842a')
  g.addColorStop(.45,'#b9b54c')
  g.addColorStop(.82,warm?'#f3c95b':'#e6d87e')
  g.addColorStop(1,'#fff0a8')
 }
 c.beginPath()
 c.moveTo(0,4*s)
 c.bezierCurveTo(-rX*1.12,rY*.32,-rX*.86,rY*.78,0,rY)
 c.bezierCurveTo(rX*.86,rY*.78,rX*1.12,rY*.32,0,4*s)
 c.closePath()
 c.fillStyle=g;c.fill()
 c.strokeStyle='rgba(46,42,16,.38)';c.lineWidth=1.5;c.stroke()
 c.strokeStyle='rgba(255,244,185,.32)';c.lineWidth=1.2
 for(const k of [-0.36,0,0.36]){
  c.beginPath();c.moveTo(0,8*s);c.quadraticCurveTo(rX*k*1.3,rY*.52,0,rY*.96);c.stroke()
 }
 drawCalyx(c,s)
 c.restore()
}

// ---------- 品种0：六盏灯（修长垂挂琥珀铃兰灯） ----------
function drawBells(c,s,o,warm){
 if(o<0.5)drawBud(c,s*lerp(1,1.12,o),step(o,0.16,0.5),'gold',warm)
 if(o<=0.02)return
 const open=stepOut(o,0,1)
 const flare=lerp(0.26,1,open)
 // 更修长优雅的钟形灯笼比例
 const h=lerp(72,118,open)*s
 const w=lerp(26,64,flare)*s
 c.save()
 pool(c,0,h*.62,w*1.95,warm?'rgba(255,192,88,.48)':'rgba(255,212,132,.44)',open)

 // 垂下发光金蕊
 const stG=stepOut(o,0.28,1)
 if(stG>0.01){
  c.save()
  for(let i=-2;i<=2;i++){
   const ang=i*0.13*flare
   const len=(h*0.36+(2-Math.abs(i))*11*s)*stG
   const ex=Math.sin(ang)*len*1.2+i*5.5*s*flare
   const ey=h*0.76+len
   c.beginPath()
   c.moveTo(i*3*s,h*0.52)
   c.quadraticCurveTo(ex*0.65,h*0.76+len*0.4,ex,ey)
   c.strokeStyle='rgba(248,196,88,.88)';c.lineWidth=2.0*s;c.stroke()
   c.fillStyle='#ffd25c'
   c.beginPath();c.ellipse(ex,ey,3.8*s,5.4*s,ang,0,tau);c.fill()
  }
  c.restore()
 }

 // 灯罩内壁暖光（从铃口透出）
 c.beginPath()
 c.ellipse(0,h*0.84,w*0.88,h*0.18,0,0,tau)
 const inner=c.createRadialGradient(0,h*0.78,w*0.05,0,h*0.84,w*0.92)
 inner.addColorStop(0,'#fff8d6')
 inner.addColorStop(.55,'#f7b854')
 inner.addColorStop(1,'rgba(176,102,38,.75)')
 c.fillStyle=inner;c.fill()

 // 修长钟形花冠（窄肩、圆腹、裙边轻翘的五瓣铃铛）
 c.beginPath()
 c.moveTo(-w*.26,6*s)
 c.bezierCurveTo(-w*.68,h*.22,-w*.78,h*.62,-w*1.16,h*.82)
 c.quadraticCurveTo(-w*.86,h*.94,-w*.58,h*.80)
 c.quadraticCurveTo(-w*.36,h*1.04,-w*.16,h*.86)
 c.quadraticCurveTo(0,h*1.06,w*.16,h*.86)
 c.quadraticCurveTo(w*.36,h*1.04,w*.58,h*.80)
 c.quadraticCurveTo(w*.86,h*.94,w*1.16,h*.82)
 c.bezierCurveTo(w*.78,h*.62,w*.68,h*.22,w*.26,6*s)
 c.closePath()
 const fg=c.createRadialGradient(0,h*.64,w*.06,0,h*.48,w*1.28)
 fg.addColorStop(0,'rgba(255,252,218,.98)')
 fg.addColorStop(.38,'rgba(248,202,118,.93)')
 fg.addColorStop(.76,'rgba(216,150,80,.90)')
 fg.addColorStop(1,'rgba(166,108,58,.88)')
 c.fillStyle=fg;c.fill()
 c.strokeStyle='rgba(118,70,32,.44)';c.lineWidth=1.5;c.stroke()

 // 半透明纵向灯棱
 c.strokeStyle='rgba(255,246,210,.38)';c.lineWidth=1.25
 for(const k of [-0.52,-0.18,0.18,0.52]){
  c.beginPath()
  c.moveTo(w*k*.32,12*s)
  c.bezierCurveTo(w*k*.75,h*.42,w*k*.92,h*.68,w*k*1.12,h*.86)
  c.stroke()
 }
 pool(c,0,h*.68,w*.50,'rgba(255,248,205,.90)',open)
 drawCalyx(c,s*1.05)
 c.restore()
}

// ---------- 品种1：寄信花（立体奶白蝴蝶兰） ----------
function drawOrchid(c,s,o,warm,idx){
 if(idx===4){
  drawBud(c,s*0.80,0,'gold',warm)
  return
 }
 if(o<0.42)drawBud(c,s*lerp(1,1.06,o),step(o,0.1,0.42),'gold',warm)
 if(o<=0.02)return
 const open=stepOut(o,0,1)
 const spread=lerp(0.16,1,open)
 // 每朵花各具朝向，底右一朵微微垂首，像原画构图
 const tilt=[-.14,.18,-.10,.14,0,.46][idx]||0
 const sc=s*lerp(0.42,1.12,open)*(idx===0?1.12:idx===5?0.94:1.0)
 c.save()
 c.translate(0,22*s*open)
 c.rotate(tilt*(0.65+0.35*open))
 pool(c,0,10*sc,138*sc,'rgba(255,224,168,.40)',open)

 // 有机手绘兰花瓣（非正圆，微带波浪边与丝绒渐变）
 const drawOrganicPetal=(ang,w,len,col0,col1,col2)=>{
  c.save()
  c.rotate(ang*spread)
  const L=len*(0.35+0.65*spread),W=w*(0.45+0.55*spread)
  c.beginPath()
  c.moveTo(0,0)
  c.bezierCurveTo(-W*0.75,-L*0.18,-W*1.12,-L*0.72,-W*0.42,-L*0.98)
  c.quadraticCurveTo(0,-L*1.08,W*0.42,-L*0.98)
  c.bezierCurveTo(W*1.12,-L*0.72,W*0.75,-L*0.18,0,0)
  c.closePath()
  const pg=c.createRadialGradient(0,-L*0.24,3,0,-L*0.58,L*0.95)
  pg.addColorStop(0,col0)
  pg.addColorStop(.55,col1)
  pg.addColorStop(1,col2)
  c.fillStyle=pg;c.fill()
  c.strokeStyle='rgba(150,120,88,.36)';c.lineWidth=1.4;c.stroke()
  // 细柔瓣脉
  c.strokeStyle='rgba(255,248,236,.42)';c.lineWidth=1.1
  for(const k of [-0.28,0,0.28]){
   c.beginPath();c.moveTo(0,-L*0.1);c.quadraticCurveTo(W*k*0.9,-L*0.55,W*k*0.55,-L*0.92);c.stroke()
  }
  c.restore()
 }
 // 后排三萼片
 drawOrganicPetal(0,48*sc,108*sc,'#fff8e6','#eedcc2','#d5bda0')
 drawOrganicPetal(2.42,40*sc,88*sc,'#fff3db','#e6d0b4','#cab092')
 drawOrganicPetal(-2.42,40*sc,88*sc,'#fff3db','#e6d0b4','#cab092')
 // 前排宽大蝶翼侧瓣
 drawOrganicPetal(-1.42,72*sc,124*sc,'#fffcf5','#f5e6cf','#dcc6ab')
 drawOrganicPetal(1.42,72*sc,124*sc,'#fffcf5','#f5e6cf','#dcc6ab')

 // 暖橙金杯状唇瓣
 const lipG=stepOut(o,0.20,1)
 if(lipG>0.01){
  c.save();c.scale(lipG,lipG)
  c.beginPath()
  c.moveTo(-26*sc,-2*sc)
  c.bezierCurveTo(-32*sc,34*sc,-16*sc,54*sc,0,56*sc)
  c.bezierCurveTo(16*sc,54*sc,32*sc,34*sc,26*sc,-2*sc)
  c.quadraticCurveTo(0,12*sc,-26*sc,-2*sc)
  c.closePath()
  const lg=c.createRadialGradient(0,16*sc,4,0,26*sc,48*sc)
  lg.addColorStop(0,'#fff5c8')
  lg.addColorStop(.45,'#f8ab4c')
  lg.addColorStop(1,'#c66828')
  c.fillStyle=lg;c.fill()
  c.strokeStyle='rgba(148,70,22,.45)';c.lineWidth=1.3;c.stroke()
  c.fillStyle='#ffe28a'
  for(const [dx,dy] of [[-9,18],[9,18],[0,26],[-6,35],[6,35]]){
   c.beginPath();c.arc(dx*sc,dy*sc,2.5*sc,0,tau);c.fill()
  }
  c.strokeStyle='#e89342';c.lineWidth=2.1*sc
  c.beginPath()
  c.moveTo(-6*sc,50*sc);c.quadraticCurveTo(-20*sc,64*sc,-11*sc,71*sc)
  c.moveTo(6*sc,50*sc);c.quadraticCurveTo(20*sc,64*sc,11*sc,71*sc)
  c.stroke()
  pool(c,0,12*sc,42*sc,'rgba(255,240,188,.85)',1)
  c.restore()
 }
 c.restore()
}

// ---------- 品种2：响铃草（朱红外翘萼片 + 暖金内钟 + 长金蕊） ----------
function drawSound(c,s,o,warm,idx){
 if(idx!==0&&idx!==3&&idx!==4){
  drawBud(c,s*lerp(0.90,0.96,o),0,'red',warm)
  return
 }
 if(o<0.42)drawBud(c,s*lerp(1,1.15,o),step(o,0.12,0.42),'red',warm)
 if(o<=0.02)return
 const open=stepOut(o,0,1)
 const sc=s*lerp(0.76,1.30,open)
 const h=lerp(74,120,open)*sc
 const w=lerp(30,92,open)*sc
 c.save()
 pool(c,0,h*.62,w*1.75,'rgba(255,176,82,.48)',open)

 // 长垂金蕊
 const stG=stepOut(o,0.28,1)
 if(stG>0.01){
  for(let i=-3;i<=3;i++){
   const len=(h*0.58+(3-Math.abs(i))*16*sc)*stG
   const ex=i*9.5*sc*open,ey=h*0.72+len
   c.beginPath()
   c.moveTo(i*2.5*sc,h*0.48)
   c.quadraticCurveTo(ex*0.65,h*0.72+len*0.45,ex,ey)
   c.strokeStyle='rgba(252,196,74,.88)';c.lineWidth=2.1*sc;c.stroke()
   c.fillStyle='#ffcf4a'
   c.beginPath();c.ellipse(ex,ey,3.8*sc,5.4*sc,0,0,tau);c.fill()
  }
 }

 // 内层暖金褶皱铃裙
 for(const k of [-1.15,-0.58,0,0.58,1.15]){
  c.save()
  c.translate(k*w*0.30,h*0.42)
  c.rotate(k*0.24*open)
  c.beginPath()
  c.moveTo(0,0)
  c.bezierCurveTo(-w*0.26,h*0.18,-w*0.30,h*0.48,0,h*0.58)
  c.bezierCurveTo(w*0.30,h*0.48,w*0.26,h*0.18,0,0)
  c.closePath()
  const ig=c.createLinearGradient(0,0,0,h*0.58)
  ig.addColorStop(0,'#fff6c8')
  ig.addColorStop(.52,'#f6ac52')
  ig.addColorStop(1,'#d4733a')
  c.fillStyle=ig;c.fill()
  c.strokeStyle='rgba(162,74,30,.35)';c.lineWidth=1.2;c.stroke()
  c.restore()
 }

 // 外层丰润朱红反卷萼片
 const wing=lerp(0.22,1,open)
 const drawSepal=(dir)=>{
  c.save();c.scale(dir,1)
  c.beginPath()
  c.moveTo(0,10*sc)
  c.bezierCurveTo(w*0.46,h*0.16,w*0.92*wing,h*0.48,w*1.42*wing,h*0.30)
  c.quadraticCurveTo(w*1.58*wing,h*0.16,w*1.32*wing,h*0.04)
  c.quadraticCurveTo(w*1.28*wing,h*0.44,w*0.74*wing,h*0.56)
  c.bezierCurveTo(w*0.36*wing,h*0.60,w*0.12,h*0.46,0,h*0.40)
  c.closePath()
  const sg=c.createLinearGradient(0,8*sc,w*1.35,h*0.45)
  sg.addColorStop(0,'#9e2820')
  sg.addColorStop(.52,'#db4b36')
  sg.addColorStop(1,'#f5825c')
  c.fillStyle=sg;c.fill()
  c.strokeStyle='rgba(88,18,14,.42)';c.lineWidth=1.4;c.stroke()
  c.restore()
 }
 drawSepal(-1);drawSepal(1)

 c.beginPath()
 c.moveTo(-15*sc,4*sc)
 c.quadraticCurveTo(-24*sc,h*0.28,-28*sc,h*0.45)
 c.quadraticCurveTo(0,h*0.56,28*sc,h*0.45)
 c.quadraticCurveTo(24*sc,h*0.28,15*sc,4*sc)
 c.closePath()
 const tg=c.createLinearGradient(0,4*sc,0,h*0.50)
 tg.addColorStop(0,'#7c6c24')
 tg.addColorStop(.30,'#b83426')
 tg.addColorStop(1,'#e56046')
 c.fillStyle=tg;c.fill()

 pool(c,0,h*0.58,w*0.55,'rgba(255,244,192,.88)',open)
 drawCalyx(c,sc*0.95,'#5e7624')
 c.restore()
}

// ---------- 品种3：逐风花（飘逸银蓝六瓣星百合） ----------
function drawWind(c,s,o,warm,idx){
 if(o<0.40)drawBud(c,s*lerp(1,0.95,o),step(o,0.1,0.40),'gold',warm)
 if(o<=0.02)return
 const open=stepOut(o,0,1)
 const sizeScale=[1.22,1.02,0.96,0.98,0.72,0.86,0.68][idx]||1
 const sc=s*lerp(0.42,1.04,open)*sizeScale
 c.save()
 c.translate(0,lerp(26,12,open)*s)
 c.rotate((idx%2===0?-0.22:0.22)*open)
 pool(c,0,0,125*sc,'rgba(178,224,255,.50)',open)

 // 六片带轻盈风势弯弧的星百合花瓣
 for(let k=0;k<6;k++){
  const ang=k*(tau/6)-Math.PI/2+idx*0.28
  const len=lerp(24,114,open)*sc*(k%2===0?1.06:0.94)
  const w=lerp(7,24,open)*sc
  const sweep=(k%2===0?1:-1)*14*sc*open
  c.save()
  c.rotate(ang)
  c.beginPath()
  c.moveTo(0,0)
  c.bezierCurveTo(-w,len*0.28,-w*0.82+sweep*0.5,len*0.72,sweep,len)
  c.bezierCurveTo(w*0.82+sweep*0.5,len*0.72,w,len*0.28,0,0)
  c.closePath()
  const pg=c.createLinearGradient(0,0,sweep,len)
  pg.addColorStop(0,'rgba(248,253,255,.98)')
  pg.addColorStop(.45,'rgba(208,230,250,.90)')
  pg.addColorStop(.82,'rgba(166,194,224,.82)')
  pg.addColorStop(1,'rgba(238,246,255,.92)')
  c.fillStyle=pg;c.fill()
  c.strokeStyle='rgba(120,152,188,.45)';c.lineWidth=1.3;c.stroke()
  c.beginPath();c.moveTo(0,4*sc);c.quadraticCurveTo(sweep*0.35,len*0.52,sweep*0.92,len*0.92)
  c.strokeStyle='rgba(255,255,255,.68)';c.lineWidth=1.3;c.stroke()
  c.restore()
 }
 // 放射金蕊
 const stG=stepOut(o,0.26,1)
 if(stG>0.01){
  for(let k=0;k<6;k++){
   const ang=k*(tau/6)+0.52+idx*0.2
   const r=38*sc*stG
   const ex=Math.cos(ang)*r,ey=Math.sin(ang)*r
   c.beginPath();c.moveTo(0,0);c.lineTo(ex,ey)
   c.strokeStyle='rgba(225,242,255,.85)';c.lineWidth=1.4*sc;c.stroke()
   c.fillStyle='#ffd866'
   c.beginPath();c.arc(ex,ey,3.3*sc,0,tau);c.fill()
  }
 }
 pool(c,0,0,38*sc,'rgba(240,249,255,.98)',open)
 c.restore()
}

// ---------- 整株生长编排（0 -> 10.35 连续无拼接） ----------
const BASE=[525,1046]

function drawPlant(c,age,kind,time,swayOn,jolt){
 const warm=plant.steps[0]===1
 const sMul=swayOn?1:0
 const wind=sMul*(Math.sin(time*0.85)*1.0+Math.sin(time*1.45)*0.35)+jolt*2.2
 const rOff=((plant.seed%97)/97-0.5)*14

 c.save()

 // 1) 最初破土时的细微松土隆起
 if(age>0.005&&age<0.85){
  const mound=Math.sin(step(age,0.005,0.85)*Math.PI)
  c.save()
  c.fillStyle='rgba(36,24,14,.62)'
  c.beginPath();c.ellipse(BASE[0],1028,18+12*mound,6+4*mound,0,0,tau);c.fill()
  c.restore()
 }

 // 2) 阶段0：胚芽立刻从土中破土而出（0.0 -> 0.55），两片子叶从芽节舒展（0.25 -> 1.55）
 const sproutG=stepOut(age,0.0,0.55)
 if(sproutG>0.002){
  const archX=lerp(-16,0,step(age,0.0,0.52))+wind*3.5
  const shootCurve=[
   BASE[0],BASE[1],
   BASE[0]+archX,lerp(BASE[1],985,sproutG),
   BASE[0]+archX*0.5,lerp(BASE[1],948,sproutG),
   BASE[0]+wind*4,lerp(BASE[1],938,sproutG)
  ]
  if(age<3.5)drawStem(c,shootCurve,sproutG,12,7,warm)

  const fidG=step(age,0.42,1.52)
  const uncurl=step(age,1.65,2.85)
  const shootTip=bez(shootCurve,sproutG)
  drawFiddlehead(c,shootTip,fidG,uncurl,warm,wind*0.04)
 }

 // 3) 两片底部叶：阶段0作子叶，阶段1无缝舒展为盆口左右两片优雅拱叶
 const cotToLow=step(age,1.65,3.85)
 const lowLG=step(age,0.22,1.42)
 if(lowLG>0.002){
  const rootY=lerp(952,1022,cotToLow)
  const wL=wind*lerp(6,16,cotToLow)
  const curveLowL=[
   BASE[0]-4,rootY,
   lerp(470,382,cotToLow),lerp(878,808,cotToLow),
   lerp(390,210,cotToLow)+wL*0.5,lerp(810,730,cotToLow),
   lerp(322,114,cotToLow)+wL,lerp(842,906,cotToLow)+wL*0.3
  ]
  drawLeaf(c,curveLowL,lowLG,lerp(48,68,cotToLow),warm,{cot:cotToLow<0.5,flip:true,skew:0.15,tipCurl:-12,seed:1,dew:cotToLow>0.4?[[0.58,1,5.5]]:null})
 }
 const lowRG=step(age,0.32,1.54)
 if(lowRG>0.002){
  const rootY=lerp(952,1024,cotToLow)
  const wR=wind*lerp(5,12,cotToLow)
  const curveLowR=[
   BASE[0]+4,rootY,
   lerp(580,624,cotToLow),lerp(884,895,cotToLow),
   lerp(654,712,cotToLow)+wR*0.4,lerp(828,860,cotToLow),
   lerp(708,754,cotToLow)+wR,lerp(858,954,cotToLow)+wR*0.2
  ]
  drawLeaf(c,curveLowR,lowRG,lerp(46,50,cotToLow),warm,{cot:cotToLow<0.5,flip:false,skew:-0.12,tipCurl:10,seed:2,dew:cotToLow>0.4?[[0.62,-1,4.5]]:null})
 }

 // 4) 阶段1：两片修长S形大叶从叶心舒展（1.65 -> 4.25）
 const bigLG=step(age,1.65,3.95)
 if(bigLG>0.002){
  const openL=step(age,1.72,4.15)
  const wBL=wind*22
  const curveBigL=[
   BASE[0]-6,1030,
   lerp(482,456,openL),lerp(810,730,openL),
   lerp(402,196,openL)+wBL*0.45,lerp(560,505,openL),
   lerp(322,92+rOff*0.5,openL)+wBL,lerp(410,272,openL)+wBL*0.25
  ]
  drawLeaf(c,curveBigL,bigLG,142,warm,{flip:true,skew:0.24,tipCurl:-36,seed:3,dew:[[0.64,1,6.5],[0.38,-1,4.8]]})
 }
 const bigRG=step(age,1.95,4.22)
 if(bigRG>0.002){
  const openR=step(age,2.02,4.25)
  const wBR=wind*20
  const curveBigR=[
   BASE[0]+6,1030,
   lerp(564,602,openR),lerp(835,775,openR),
   lerp(644,820,openR)+wBR*0.45,lerp(630,610,openR),
   lerp(724,992+rOff*0.5,openR)+wBR,lerp(510,432,openR)-wBR*0.2
  ]
  drawLeaf(c,curveBigR,bigRG,114,warm,{flip:false,skew:-0.22,tipCurl:32,seed:4,dew:[[0.72,1,7.5],[0.54,1,5.0]]})
 }

 // 5) 阶段2：主花茎抽出（4.25 -> 6.00），每条分枝严格在主茎长过节位后从 0 开始萌发
 const stemG=step(age,4.22,6.02)
 if(stemG>0.002){
  const mainStem=[
   BASE[0],1034,
   BASE[0]-4+wind*4,740,
   492+wind*12,410,
   476+wind*18,162
  ]
  drawStem(c,mainStem,stemG,17,8.5,warm)

  const topOrigin=bez(mainStem,1)
  const topArch=[
   topOrigin[0],topOrigin[1],
   452+wind*20,56,
   356+wind*24,46,
   320+wind*25,112
  ]

  // 分枝生长进度直接由主茎是否长过该节位(stemG > nd.t)与时间共同平滑驱动，保证零跳变
  const nodes=[
   {t:1.0,  born:5.95, dur:0.95, p:topArch, top:true},
   {t:0.78, born:5.52, dur:1.02, dx:[54,154,182],  dy:[-115,-128,-50]},
   {t:0.62, born:5.24, dur:1.02, dx:[-42,-114,-118],dy:[-95,-96,-34]},
   {t:0.48, born:5.02, dur:1.02, dx:[56,146,164],  dy:[-96,-92,-28]},
   {t:0.34, born:4.82, dur:1.02, dx:[-44,-116,-120],dy:[-96,-88,-24]},
   {t:0.20, born:4.64, dur:1.06, dx:[78,196,252],  dy:[-126,-116,-40]}
  ]

  const bloomT=step(age,7.15,10.35)
  const pendingFlowers=[]

  nodes.forEach((nd,j)=>{
   // 确保主茎先长过节位，分枝才从 0 平滑长出
   const g=nd.top
    ? step(age,nd.born,nd.born+nd.dur)
    : Math.min(step(stemG,nd.t,Math.min(1,nd.t+0.25)),step(age,nd.born,nd.born+nd.dur))
   if(g<=0.002)return

   let ped
   if(nd.top){
    ped=nd.p
   }else{
    const o=bez(mainStem,nd.t)
    const sw=wind*(10+12*nd.t)+Math.sin(time*1.25+j*1.4)*sMul*4.5
    ped=[
     o[0],o[1],
     o[0]+nd.dx[0]+sw*0.35,o[1]+nd.dy[0],
     o[0]+nd.dx[1]+sw*0.75,o[1]+nd.dy[1],
     o[0]+nd.dx[2]+sw,     o[1]+nd.dy[2]
    ]
   }
   drawStem(c,ped,g,8.2,4.4,warm)

   const budG=stepOut(g,0.40,1.0)
   if(budG>0.005){
    const tip=bez(ped,g)
    const nod=sMul*0.04*Math.sin(time*1.15+j*1.35)+jolt*0.08
    const open=bloomT>0?step(bloomT,0.06*j,0.58+0.40*(j/nodes.length)):0
    pendingFlowers.push({tip,budG,open,nod,j})
   }
  })

  // 逐风花第7朵小侧枝：开花期从主茎中段节位萌发长出
  if(kind===3&&bloomT>0.02){
   const o=bez(mainStem,0.54)
   const sw=wind*14+Math.sin(time*1.3+9)*sMul*4
   const ped7=[o[0],o[1],o[0]+26,o[1]-95,o[0]+64+sw*0.6,o[1]-138,o[0]+86+sw,o[1]-124]
   const g7=step(bloomT,0.02,0.55)
   drawStem(c,ped7,g7,5.8,3.2,warm)
   const b7=stepOut(g7,0.45,1)
   if(b7>0.01){
    const tip7=bez(ped7,g7)
    const open7=step(bloomT,0.35,0.95)
    pendingFlowers.push({tip:tip7,budG:b7,open:open7,nod:sMul*0.04*Math.sin(time*1.3+6),j:6})
   }
  }

  pendingFlowers.forEach(({tip,budG,open,nod,j})=>{
   c.save()
   c.translate(tip[0],tip[1])
   c.rotate(nod)
   if(open<=0.002){
    drawBud(c,budG,0,'gold',warm)
   }else if(kind===0){
    drawBells(c,budG,open,warm)
   }else if(kind===1){
    drawOrchid(c,budG,open,warm,j)
   }else if(kind===2){
    drawSound(c,budG,open,warm,j)
   }else{
    drawWind(c,budG,open,warm,j)
   }
   c.restore()
  })
 }

 c.restore()
}

// ---------- 动画状态机与交互 ----------
let plant,age=0,target=0,active=0,rewind=false,playing=false,done,stopped=false,ready=false
let handle=0,then=0,serial=0,pressed=-20000,water=-20000
const t0=performance.now()

function wake(){
 if(!ready||stopped||document.hidden||handle)return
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
   pool(ctx,x,y,r*1.18,light,d*(.04+pulse*.30))
   if(pulse)pool(ctx,x,y,r*.34,'#ffe9ac',pulse*.36)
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

function surface(c,w){
 if(c.canvas.width!==w){c.canvas.width=w;c.canvas.height=Math.round(w*4/3)}
 c.setTransform(w/405,0,0,w/405,0,0)
 c.clearRect(0,0,405,540)
 c.imageSmoothingQuality='high'
}

function frame(){
 handle=0
 if(!ready||stopped||document.hidden)return
 const now=performance.now(),dt=Math.min(.08,(now-then)/1000);then=now
 if(rewind){
  age=Math.max(ends[2],age-5*dt)
  if(age===ends[2]){rewind=false;active=plant.steps[2]??0}
 }else age=Math.min(target,age+dt*(playing?1:1.16))
 const moving=age!==target||rewind
 const still=reduced.matches
 const dpr=Math.min(devicePixelRatio||1,2)
 const w=Math.min(810,Math.max(480,Math.round(canvas.clientWidth*dpr)))
 surface(ctx,w)
 ctx.save()
 const zoom=1+(matchMedia('(max-aspect-ratio:1/1)').matches?.18:.34)*(1-step(age,1.65,4.18))
 ctx.translate(196,522);ctx.scale(zoom,zoom);ctx.translate(-196,-522)
 ctx.scale(405/1086,405/1086)
 buildPot()
 const pt=(now-pressed)/1000
 const jolt=pt>=0&&pt<2.2&&!still?Math.exp(-pt*2.3)*Math.sin(pt*12):0
 if(potBack)ctx.drawImage(potBack,0,0)
 drawPlant(ctx,age,active,(now-t0)/1000,!still,jolt)
 if(potFront)ctx.drawImage(potFront,0,0)
 ctx.restore()

 shimmer(pt)
 rain(playing||age<7.15&&target===10.35?age-4.2:(now-water)/1000)
 if(playing){
  const msg=age<1.65?'一粒种子，醒了。':age<4.25?'新叶正朝着光舒展。':age<7.15?'枝头慢慢结出了花苞。':'花开了。'
  if($('line').textContent!==msg)$('line').textContent=msg
  if(!moving){playing=false;done?.()}
 }
 if(moving||!still||now-pressed<3050||now-water<1680)handle=requestAnimationFrame(frame)
}

async function prepare(){
 const current=++serial
 ready=false;cancelAnimationFrame(handle);handle=0
 try{
  await fetchPlate(6)
  if(current!==serial)return
  ready=true;wake()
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
 else if(reduced.matches){age=target;fn?.()}
 else{age=0;playing=true;done=fn}
 prepare()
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
  if(c.canvas.width!==1086){c.canvas.width=1086;c.canvas.height=1448}
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,1086,1448)
  if(i<3){
   c.save();c.beginPath();c.rect(0,0,1086,1022);c.clip()
   c.drawImage(art[i],0,0);c.restore()
   c.save();c.beginPath();c.rect(0,1022,1086,426);c.clip()
   c.drawImage(art[6],0,0);c.restore()
  }else c.drawImage(art[i],0,0)
  panel.style.visibility='visible'
 }catch{
  if(turn===artRequest)$('artName').textContent='花房素材还没到齐，请重试。'
 }
}

document.addEventListener('visibilitychange',()=>{
 if(document.hidden){cancelAnimationFrame(handle);handle=0}
 else wake()
})
reduced.addEventListener?.('change',()=>wake())
