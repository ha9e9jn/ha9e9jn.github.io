// 植物培养室 · 连续生长版
// 花盆、叶片、花苞和花朵都取自原来的植物画稿（运行时按轮廓从原图中分出各部分），
// 但不再用遮罩在几张静态图之间切换：每一片叶从基部沿自身方向伸长、展开，
// 花茎沿曲线长出，花苞在枝头垂下长大，开花时花苞慢慢张开成原来那朵花。
// 整株和各部分随时间轻轻摇曳。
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
const step=(t,a,b)=>smooth((t-a)/(b-a))
const lerp=(a,b,t)=>a+(b-a)*t
const tau=Math.PI*2
const ends=[1.65,4.25,7.15,10.35]
const blooms=[
 [[117,65,53],[247,104,47],[142,155,48],[255,193,49],[155,238,43],[288,288,51]],
 [[123,77,76],[253,105,62],[137,180,65],[237,202,61],[293,291,58]],
 [[120,97,75],[264,167,65],[157,244,63]],
 [[124,72,70],[252,105,58],[133,162,57],[223,157,32],[265,205,59],[155,237,35],[299,287,48]]
]

// ---------- 曲线 ----------
function bez(p,t){
 const s=1-t
 return [s*s*s*p[0]+3*s*s*t*p[2]+3*s*t*t*p[4]+t*t*t*p[6],
         s*s*s*p[1]+3*s*s*t*p[3]+3*s*t*t*p[5]+t*t*t*p[7]]
}
function bezD(p,t){
 const s=1-t
 return [3*s*s*(p[2]-p[0])+6*s*t*(p[4]-p[2])+3*t*t*(p[6]-p[4]),
         3*s*s*(p[3]-p[1])+6*s*t*(p[5]-p[3])+3*t*t*(p[7]-p[5])]
}
function bezSplit(p,t){
 const L=(a,b)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)]
 const P=[p[0],p[1]],A=[p[2],p[3]],B=[p[4],p[5]],C=[p[6],p[7]]
 const ab=L(P,A),bc=L(A,B),cd=L(B,C),abc=L(ab,bc),bcd=L(bc,cd),m=L(abc,bcd)
 return [[P[0],P[1],ab[0],ab[1],abc[0],abc[1],m[0],m[1]],[m[0],m[1],bcd[0],bcd[1],cd[0],cd[1],C[0],C[1]]]
}
const bezAt=(p,t)=>t<=0?p:t>=1?p:bezSplit(p,t)[0]
function pool(c,x,y,r,color,amount=1,core=.1){
 if(r<.1||amount<=0)return
 c.save();c.globalAlpha*=clamp(amount)
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,color);g.addColorStop(core,color);g.addColorStop(1,'transparent')
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore()
}
function strokeStem(c,p,g,w0,w1,color='#6f8426',hi='rgba(196,206,96,.42)'){
 if(g<=.001)return
 const seg=bezAt(p,g),N=28
 const side=s=>{
  const pts=[]
  for(let i=0;i<=N;i++){
   const t=i/N,[x,y]=bez(seg,t),d=bezD(seg,t),l=Math.hypot(d[0],d[1])||1
   const w=lerp(w0,w1,t*g)/2
   pts.push([x+s*(-d[1]/l)*w,y+s*(d[0]/l)*w])
  }
  return pts
 }
 const a=side(1),b=side(-1)
 c.beginPath();a.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]))
 for(let i=N;i>=0;i--)c.lineTo(b[i][0],b[i][1])
 c.closePath()
 const g0=a[0],g1=b[0]
 const grad=c.createLinearGradient(g0[0],g0[1],g1[0],g1[1])
 grad.addColorStop(0,'#4d6218');grad.addColorStop(.45,color);grad.addColorStop(1,'#8a9a30')
 c.fillStyle=grad;c.fill()
 c.beginPath()
 for(let i=0;i<=N;i++){const [x,y]=bez(seg,i/N);i?c.lineTo(x,y):c.moveTo(x,y)}
 c.strokeStyle=hi;c.lineWidth=Math.max(1,w0*.18);c.stroke()
}

// ---------- 从原画中分出各部分 ----------
function cut(img,poly,opt={}){
 const W=img.naturalWidth,H=img.naturalHeight
 const xs=poly.map(p=>p[0]),ys=poly.map(p=>p[1])
 const x0=Math.max(0,Math.floor(Math.min(...xs))-3),y0=Math.max(0,Math.floor(Math.min(...ys))-3)
 const x1=Math.min(W,Math.ceil(Math.max(...xs))+3),y1=Math.min(H,Math.ceil(Math.max(...ys))+3)
 const c=document.createElement('canvas');c.width=x1-x0;c.height=y1-y0
 const g=c.getContext('2d',{willReadFrequently:true})
 g.save();g.translate(-x0,-y0)
 g.beginPath();poly.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.clip()
 g.drawImage(img,0,0);g.restore()
 if(opt.dropGreen||opt.dropDark){
  const im=g.getImageData(0,0,c.width,c.height),d=im.data
  for(let i=0;i<d.length;i+=4){
   const r=d[i],gg=d[i+1],b=d[i+2]
   if(opt.dropGreen&&gg>=r-2&&gg>b+18)d[i+3]=0
   if(opt.dropDark&&r+gg+b<opt.dropDark)d[i+3]=0
  }
  g.putImageData(im,0,0)
 }
 return {c,x0,y0}
}
let parts=null,pot=null
const leafPolys={
 L:[[520,1010],[478,905],[432,805],[362,705],[282,605],[212,525],[160,435],[138,350],[150,300],[118,282],[50,276],[60,262],[112,252],[180,262],[250,296],[322,346],[382,396],[432,456],[472,526],[502,616],[522,716],[532,816],[542,916],[548,1010]],
 R:[[528,1010],[536,905],[556,805],[596,705],[656,625],[726,565],[816,515],[896,475],[956,444],[1012,432],[1018,444],[990,452],[950,470],[944,520],[884,580],[804,640],[724,720],[654,820],[594,920],[562,1010]],
 BL:[[470,1010],[440,930],[400,880],[330,830],[250,800],[180,790],[140,810],[115,850],[105,905],[125,890],[140,850],[170,820],[230,815],[300,830],[370,870],[430,940],[480,1010]],
 BR:[[545,1010],[590,960],[640,925],[690,910],[730,920],[755,950],[745,975],[725,950],[690,935],[640,950],[590,985],[565,1010]]
}
// 叶片：poly、基部支点、叶轴方向（指向叶尖）、出现时间
const leafSpec=[
 {k:'BL',piv:[492,1002],tip:[125,880],t0:1.7,t1:3.9,ph:.3},
 {k:'BR',piv:[560,1002],tip:[745,905],t0:2.0,t1:4.1,ph:1.9},
 {k:'L',piv:[512,1000],tip:[80,275],t0:1.62,t1:3.8,ph:0},
 {k:'R',piv:[540,1000],tip:[1000,440],t0:1.9,t1:4.05,ph:1.1}
]
const budPolys=[
 [[282,104],[300,96],[330,96],[356,110],[368,140],[366,180],[350,215],[330,240],[318,232],[300,200],[286,160]],
 [[626,236],[650,230],[676,240],[696,270],[700,310],[688,345],[670,368],[656,350],[636,310],[626,270]],
 [[352,362],[376,356],[404,362],[424,390],[430,430],[418,470],[400,502],[386,486],[364,440],[352,400]],
 [[642,482],[666,476],[694,484],[714,512],[720,552],[706,592],[688,618],[672,600],[652,556],[642,520]],
 [[362,592],[386,586],[414,592],[434,620],[440,660],[428,700],[410,732],[396,716],[374,670],[362,630]],
 [[756,730],[780,724],[808,732],[828,760],[834,800],[820,840],[802,866],[788,850],[766,806],[756,766]]
]
// 花苞顶端（花梗连接处）
const budTop=[[326,100],[662,234],[392,360],[682,480],[400,590],[796,728]]
// 各品种花朵的轮廓（按 budTop 同样顺序）与连接点
const flowerPolys=[
 [[[196,104],[240,92],[300,92],[350,104],[392,130],[404,170],[398,214],[372,250],[330,276],[290,280],[246,262],[214,226],[200,180]],
  [[600,214],[640,204],[700,206],[750,224],[790,256],[800,300],[790,344],[760,380],[716,400],[670,398],[630,376],[604,334],[596,280]],
  [[262,340],[300,330],[356,330],[404,346],[440,376],[450,416],[440,456],[410,490],[366,506],[322,502],[286,480],[264,440],[258,390]],
  [[640,460],[680,450],[736,452],[784,470],[820,500],[830,540],[820,580],[790,612],[746,628],[700,624],[664,602],[642,562],[636,510]],
  [[330,580],[370,570],[424,572],[470,590],[506,620],[516,660],[506,700],[476,732],[432,748],[386,744],[350,722],[330,682],[326,630]],
  [[700,690],[740,680],[796,682],[842,700],[878,730],[888,770],[878,810],[848,842],[804,858],[758,854],[722,832],[702,792],[696,740]]],
 [[[558,206],[554,252],[541,296],[520,337],[491,372],[457,401],[417,423],[374,436],[330,441],[285,436],[242,423],[203,401],[168,372],[140,337],[119,296],[106,252],[102,206],[106,161],[119,117],[140,76],[168,41],[203,12],[242,-10],[285,-23],[330,-28],[374,-23],[417,-10],[457,12],[491,41],[520,76],[541,117],[554,161]],[[865,282],[861,319],[850,355],[833,388],[810,417],[782,441],[750,458],[715,469],[678,473],[642,469],[607,458],[575,441],[547,417],[524,388],[506,355],[496,319],[492,282],[496,244],[506,208],[524,175],[547,146],[575,123],[607,105],[642,94],[678,90],[715,94],[750,105],[782,123],[810,146],[833,175],[850,208],[861,244]],[[563,483],[559,522],[548,559],[530,594],[505,624],[476,649],[442,668],[405,679],[367,683],[329,679],[293,668],[259,649],[229,624],[205,594],[187,559],[176,522],[172,483],[176,444],[187,406],[205,371],[229,341],[259,316],[293,297],[329,286],[367,282],[405,286],[442,297],[476,316],[505,341],[530,371],[548,406],[559,444]],[[819,542],[815,578],[805,614],[788,646],[765,675],[737,698],[706,715],[671,726],[636,730],[600,726],[565,715],[534,698],[506,675],[483,646],[466,614],[456,578],[452,542],[456,505],[466,470],[483,437],[506,409],[534,385],[565,368],[600,357],[636,354],[671,357],[706,368],[737,385],[765,409],[788,437],[805,470],[815,505]],[[960,780],[957,815],[947,849],[931,880],[909,907],[882,929],[852,946],[820,956],[786,959],[752,956],[719,946],[689,929],[663,907],[641,880],[625,849],[615,815],[611,780],[615,745],[625,712],[641,681],[663,654],[689,632],[719,615],[752,605],[786,601],[820,605],[852,615],[882,632],[909,654],[931,681],[947,712],[957,745]]],
 [[[547,260],[543,305],[530,349],[509,389],[481,424],[447,452],[408,474],[366,487],[322,491],[278,487],[236,474],[197,452],[163,424],[134,389],[114,349],[101,305],[97,260],[101,215],[114,172],[134,132],[163,97],[197,68],[236,46],[278,33],[322,29],[366,33],[408,46],[447,68],[481,97],[509,132],[530,172],[543,215]],[[903,448],[899,487],[888,525],[870,559],[846,590],[816,614],[783,633],[746,644],[708,648],[670,644],[633,633],[599,614],[570,590],[546,559],[528,525],[516,487],[513,448],[516,409],[528,371],[546,336],[570,306],[599,281],[633,263],[670,251],[708,247],[746,251],[783,263],[816,281],[846,306],[870,336],[888,371],[899,409]],[[610,654],[607,692],[596,729],[578,762],[555,792],[526,816],[493,834],[458,845],[421,849],[384,845],[349,834],[316,816],[287,792],[264,762],[246,729],[235,692],[232,654],[235,616],[246,580],[264,546],[287,517],[316,493],[349,475],[384,464],[421,460],[458,464],[493,475],[526,493],[555,517],[578,546],[596,580],[607,616]]],
 [[[543,193],[539,235],[527,276],[507,313],[481,346],[449,373],[413,392],[374,405],[333,409],[291,405],[252,392],[216,373],[184,346],[158,313],[138,276],[126,235],[122,193],[126,151],[138,110],[158,73],[184,40],[216,14],[252,-6],[291,-19],[333,-23],[374,-19],[413,-6],[449,14],[481,40],[507,73],[527,110],[539,151]],[[850,282],[847,316],[837,350],[821,381],[799,408],[773,430],[742,447],[710,457],[676,460],[642,457],[609,447],[579,430],[553,408],[531,381],[515,350],[505,316],[502,282],[505,247],[515,213],[531,182],[553,155],[579,133],[609,116],[642,106],[676,103],[710,106],[742,116],[773,133],[799,155],[821,182],[837,213],[847,247]],[[528,434],[525,469],[515,502],[499,532],[478,559],[452,581],[422,597],[390,607],[357,610],[323,607],[291,597],[262,581],[236,559],[214,532],[198,502],[189,469],[185,434],[189,400],[198,367],[214,337],[236,310],[262,288],[291,272],[323,262],[357,259],[390,262],[422,272],[452,288],[478,310],[499,337],[515,367],[525,400]],[[694,421],[692,440],[687,459],[678,476],[666,491],[651,503],[635,512],[617,518],[598,520],[579,518],[561,512],[545,503],[530,491],[518,476],[509,459],[504,440],[502,421],[504,402],[509,383],[518,366],[530,351],[545,339],[561,330],[579,324],[598,322],[617,324],[635,330],[651,339],[666,351],[678,366],[687,383],[692,402]],[[888,550],[884,585],[874,619],[858,651],[836,678],[809,701],[778,718],[745,728],[711,732],[676,728],[643,718],[612,701],[585,678],[563,651],[547,619],[537,585],[533,550],[537,514],[547,480],[563,449],[585,421],[612,398],[643,382],[676,371],[711,368],[745,371],[778,382],[809,398],[836,421],[858,449],[874,480],[884,514]],[[521,636],[519,657],[513,677],[503,695],[490,712],[474,725],[456,735],[436,741],[416,743],[395,741],[375,735],[357,725],[341,712],[328,695],[319,677],[313,657],[311,636],[313,614],[319,594],[328,576],[341,559],[357,546],[375,536],[395,530],[416,528],[436,530],[456,536],[474,546],[490,559],[503,576],[513,594],[519,614]],[[946,770],[943,798],[935,826],[922,852],[904,874],[882,893],[857,906],[830,915],[802,918],[774,915],[747,906],[722,893],[700,874],[682,852],[669,826],[660,798],[658,770],[660,741],[669,713],[682,687],[700,665],[722,647],[747,633],[774,624],[802,622],[830,624],[857,633],[882,647],[904,665],[922,687],[935,713],[943,741]]]
]
const flowerTop=[
 [[330,100],[668,212],[330,336],[700,458],[400,578],[770,688]],
 [[330,206],[678,282],[367,483],[636,542],[786,780]],
 [[322,260],[708,448],[421,654]],
 [[333,193],[676,282],[357,434],[598,421],[711,550],[416,636],[802,770]]
]
// 花梗：从主茎到花苞顶端
const pedicels=[
 [452,150, 400,70, 330,60, 326,100],
 [470,250, 560,190, 650,180, 662,234],
 [486,360, 420,320, 380,320, 392,360],
 [500,470, 600,420, 690,430, 682,480],
 [512,580, 440,540, 390,545, 400,590],
 [522,700, 640,650, 790,670, 796,728]
]
const mainStem=[526,1002, 520,720, 500,420, 452,190]
const archStem=[452,190, 424,96, 372,58, 404,96]

function buildPot(){
 if(pot||!art[6])return
 const src=art[6],W=src.naturalWidth,H=src.naturalHeight
 const pc=document.createElement('canvas');pc.width=W;pc.height=H
 const p=pc.getContext('2d',{willReadFrequently:true})
 p.drawImage(src,0,0)
 const img=p.getImageData(0,0,W,H),d=img.data
 for(let y=0;y<1000;y++)for(let x=0;x<W;x++)d[(y*W+x)*4+3]=0
 const x0=446,x1=612,sx=336
 for(let y=996;y<1044;y++){
  const fy=Math.min(1,(y-996)/6,(1043-y)/6)
  for(let x=x0;x<x1;x++){
   const fx=Math.min(1,(x-x0)/10,(x1-1-x)/10)
   const a=clamp(Math.min(fx,fy))
   const i=(y*W+x)*4,j=(y*W+(x-x0+sx))*4
   for(let k=0;k<4;k++)d[i+k]=d[i+k]*(1-a)+d[j+k]*a
  }
 }
 p.putImageData(img,0,0)
 pot=pc
}
// 幼苗：子叶来自幼苗原画，按原版的对位方式放回同一只花盆
const sproutMap={s:218.7/405,dx:86/405*1086,dy:248/540*1448}
function buildParts(){
 if(parts||!art[5]||!art[6]||!art[4])return
 const P={leaves:{}}
 for(const k in leafPolys)P.leaves[k]=cut(art[5],leafPolys[k])
 P.buds=budPolys.map(p=>cut(art[6],p,{dropGreen:true}))
 // 子叶
 const sm=sproutMap
 const sp=art[4]
 const cotPoly=[[300,470],[300,380],[250,330],[180,290],[120,250],[60,230],[20,225],[60,200],[140,190],[230,210],[300,250],[340,300],[360,380],[380,470]]
 P.cotL=cut(sp,[[470,505],[440,470],[400,440],[340,420],[290,395],[240,360],[200,320],[170,280],[135,245],[130,225],[170,212],[230,212],[300,225],[360,250],[410,290],[445,340],[470,400],[490,460],[505,505]])
 P.cotR=cut(sp,[[540,505],[575,470],[620,440],[680,410],[740,380],[800,345],[860,310],[905,280],[915,262],[880,250],[820,250],[750,262],[690,290],[640,330],[600,380],[570,430],[545,480]])
 P.cotC=cut(sp,[[488,505],[490,440],[496,370],[505,310],[525,255],[555,215],[585,200],[612,212],[606,240],[580,250],[560,240],[545,270],[530,320],[522,380],[520,440],[525,505]])
 parts=P
}

// ---------- 绘制 ----------
const BASE=[524,1006]
function drawLeafSprite(c,sp,piv,axis,g,sway){
 if(g<=.001)return
 const len=step(g,0,.78),wide=.18+.82*step(g,.12,1)
 const fold=(1-step(g,.05,.85))
 c.save()
 c.translate(piv[0],piv[1])
 c.rotate(sway)
 c.rotate(axis)
 // 初生时叶片卷着、偏向一侧，随后舒展开
 c.rotate(fold*.55)
 c.scale(wide*(1-.35*fold),Math.max(.02,len))
 c.rotate(-axis)
 c.translate(-piv[0],-piv[1])
 c.globalAlpha*=step(g,0,.12)
 c.drawImage(sp.c,sp.x0,sp.y0)
 c.restore()
}
function drawCotyledons(c,age,time,swayOn){
 const sm=sproutMap
 const fade=1-step(age,3.4,4.25)
 if(fade<=0)return
 c.save()
 c.globalAlpha*=fade
 c.translate(sm.dx,sm.dy);c.scale(sm.s,sm.s)
 const piv=[505,500]
 const list=[[parts.cotL,.2,1.35,-1],[parts.cotR,.35,1.5,1],[parts.cotC,.6,1.65,1]]
 list.forEach(([sp,a,b,dir],i)=>{
  const g=step(age,a,b)
  if(g<=0)return
  const len=step(g,0,.8),wide=.3+.7*step(g,.2,1)
  const curl=(1-step(g,.1,.9))
  c.save()
  c.translate(piv[0],piv[1])
  c.rotate((swayOn?.02*Math.sin(time*1.2+i):0)+dir*curl*.35)
  c.scale(wide,Math.max(.02,len))
  c.globalAlpha*=step(g,0,.15)
  c.translate(-piv[0],-piv[1])
  c.drawImage(sp.c,sp.x0,sp.y0)
  c.restore()
 })
 c.restore()
}
function drawSpriteAt(c,sp,anchor,scale,sx,sy,rot,alpha){
 if(alpha<=0||scale<=0)return
 c.save()
 c.globalAlpha*=alpha
 c.translate(anchor[0],anchor[1]);c.rotate(rot);c.scale(sx*scale,sy*scale);c.translate(-anchor[0],-anchor[1])
 c.drawImage(sp.c,sp.x0,sp.y0)
 c.restore()
}
function drawPlant(c,age,kind,time,swayOn){
 const sway=swayOn?1:0
 c.save()
 c.translate(BASE[0],BASE[1]);c.rotate(sway*.010*Math.sin(time*.8));c.translate(-BASE[0],-BASE[1])
 drawCotyledons(c,age,time,swayOn)
 leafSpec.forEach((lf,i)=>{
  const g=step(age,lf.t0,lf.t1)
  if(g<=0)return
  const axis=Math.atan2(lf.tip[0]-lf.piv[0],-(lf.tip[1]-lf.piv[1]))
  const flut=sway*.014*Math.sin(time*1.15+lf.ph)
  drawLeafSprite(c,parts.leaves[lf.k],lf.piv,axis,g,flut)
 })
 // 主花茎与顶端弯弓
 const sg=step(age,4.2,6.2)
 if(sg>0)strokeStem(c,mainStem,sg,16,9,'#6d8224')
 const ag=step(age,5.8,6.8)
 if(ag>0)strokeStem(c,archStem,ag,9,5,'#748a28')
 // 花苞与花
 const bloomT=step(age,7.15,10.35)
 const fp=flowerPolys[kind],ft=flowerTop[kind]
 pedicels.forEach((ped,j)=>{
  const born=4.55+1.5*j/pedicels.length
  const g=step(age,born,born+1.1)
  if(g<=0)return
  strokeStem(c,ped,g,6,3.4,'#748a2a')
  const bg=step(g,.5,1)
  if(bg<=0)return
  const nod=sway*.035*Math.sin(time*1.05+j*1.3)
  const top=budTop[j]
  c.save();c.translate(top[0],top[1]);c.rotate(nod);c.translate(-top[0],-top[1])
  // 花苞：长大，开花时渐渐张开、隐去
  const fade=kind===0?1-step(bloomT,.12+.06*j,.55+.05*j):1-step(bloomT,.05,.45)
  drawSpriteAt(c,parts.buds[j],top,bg,1,1,0,step(bg,0,.3)*fade)
  c.restore()
 })
 if(bloomT>0&&fp&&ft&&parts.flowers?.[kind]){
  const n=fp.length
  ft.forEach((top,j)=>{
   const o=step(bloomT,.06+.5*j/n,.62+.36*j/n)
   if(o<=.001)return
   const nod=sway*.03*Math.sin(time*1.05+j*1.3)
   // 花从花梗处由小变大，花瓣从合拢到展开
   const fs=.22+.78*step(o,0,1)
   const openX=.5+.5*step(o,.05,.95)
   drawSpriteAt(c,parts.flowers[kind][j],top,fs,openX,fs<.22?.22:1,nod,step(o,0,.35))
  })
 }
 c.restore()
}

// ---------- 状态机（与原版一致） ----------
let plant,age=0,target=0,active=0,rewind=false,playing=false,done,stopped=false,ready=false
let handle=0,then=0,serial=0,pressed=-20000,water=-20000
const t0=performance.now()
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
function surface(c,w){
 if(c.canvas.width!==w){c.canvas.width=w;c.canvas.height=Math.round(w*4/3)}
 c.setTransform(w/405,0,0,w/405,0,0)
 c.clearRect(0,0,405,540)
 c.imageSmoothingQuality='high'
}
function ensureFlowers(kind){
 if(!parts||!art[kind]||parts.flowers?.[kind])return
 if(!flowerPolys[kind])return
 parts.flowers??={}
 parts.flowers[kind]=flowerPolys[kind].map(p=>cut(art[kind],p,{dropGreen:true}))
}
function frame(){
 handle=0
 if(!ready||stopped)return
 const now=performance.now(),dt=Math.min(.1,(now-then)/1000);then=now
 if(rewind){
  age=Math.max(ends[2],age-5*dt)
  if(age===ends[2]){rewind=false;active=plant.steps[2]??0}
 }else age=Math.min(target,age+dt*(playing?1:1.16))
 const moving=age!==target||rewind
 const still=reduced.matches
 const w=Math.min(1086,Math.max(540,Math.round(canvas.clientWidth*(devicePixelRatio||1))))
 surface(ctx,w)
 ctx.save()
 // 原版的缓慢拉远：幼苗阶段看得更近，长出叶子后回到全景
 const zoom=1+(matchMedia("(max-aspect-ratio:1/1)").matches?.18:.38)*(1-step(age,1.65,4.18))
 ctx.translate(196,522);ctx.scale(zoom,zoom);ctx.translate(-196,-522)
 ctx.scale(405/1086,405/1086)
 buildPot();buildParts()
 if(age>7.1||target>7.15)ensureFlowers(active)
 if(parts&&pot)drawPlant(ctx,age,active,(now-t0)/1000,!still)
 if(pot)ctx.drawImage(pot,0,0)
 ctx.restore()
 shimmer((now-pressed)/1000)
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
 const needed=new Set([4,5,6])
 if(Number.isInteger(plant.steps[2]))needed.add(plant.steps[2])
 if(rewind)needed.add(active)
 try{
  await Promise.all([...needed].map(fetchPlate))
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
reduced.addEventListener?.('change',()=>wake())
