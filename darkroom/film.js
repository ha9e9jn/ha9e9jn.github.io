// Deterministic silver prints. Geometry is independent of time and output resolution.
export function rng(seed){
 return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
}
const clamp=x=>Math.max(0,Math.min(1,x))
export function renderFilm(c,{width:w,height:h,seed,seconds,startMs}){
 const r=rng(seed),pi=Math.PI*2,scale=w/900
 const length=Math.max(0,seconds),light=clamp(Math.log1p(length)/10.3)
 const bleach=clamp(Math.log1p(Math.max(0,length-42000)/34000)/2.5)
 const angle=Math.min(5.8,.00019+length/28800*1.38)
 const cx=60+r()*780,cy=-170+r()*730
 const base=r()*pi,dir=r()<.5?-1:1
 c.save();c.scale(scale,scale)
 c.fillStyle='#0a0b0d';c.fillRect(0,0,900,600)
 function fog(x,y,rad,col,alpha){
  c.globalAlpha=alpha
  const g=c.createRadialGradient(x,y,0,x,y,rad)
  g.addColorStop(0,col);g.addColorStop(1,'transparent')
  c.fillStyle=g;c.fillRect(x-rad,y-rad,rad*2,rad*2)
 }
 c.globalCompositeOperation='lighter'
 for(let j=0;j<96;j++){
  const x=r()*1100-100,y=300+165*Math.cos(x*.005+base)+(r()-.5)*230
  fog(x,y,20+r()*180,'#a69681',(.005+r()*.029)*light)
 }
 c.lineCap='round'
 for(let i=0;i<3800;i++){
  const x=r()*1560-330,y=r()*1320-360,a=Math.atan2(y-cy,x-cx)
  const d=Math.hypot(x-cx,y-cy),s=r()**7,lum=r(),col=r()
  const k=clamp((light*.97+lum-.99)*3.5)*(.085+.915*s)
  if(!k)continue
  c.strokeStyle=col<.27?'#deb792':col>.77?'#b3cbda':'#f0e6d1'
  const end=a+dir*angle
  function line(thick,alpha){
   c.globalAlpha=alpha;c.lineWidth=thick;c.beginPath()
   c.arc(cx,cy,d,a,end,dir<0);c.stroke()
  }
  if(i<17||s>.89)line(5.5,k*.052)
  line(.37+s*1.36,k*(1-.30*light))
  if(s>.55){
   fog(x,y,1+s*2.7,'#ffe8cf',k*.36)
   fog(cx+Math.cos(end)*d,cy+Math.sin(end)*d,1+s*1.4,'#ffe5bc',k*.58)
  }
 }
 // Bright landmarks remain on a short exposure, then stretch into fine trails.
 const beacons=rng(seed^1905)
 for(let j=0;j<43;j++){
  const x=55+beacons()*790,y=45+beacons()*510
  const power=clamp(.52+light*3-j/24)*(1-.42*light)
  if(!power)continue
  const radius=j%6===0?2.3:1.13
  fog(x,y,6*radius,'#ffe7cd',power*.14)
  fog(x,y,1.8*radius,'#f8e4cc',power*.64)
  c.fillStyle='#ffffec';c.globalAlpha=power;c.beginPath();c.arc(x,y,radius*.65,0,pi);c.fill()
  c.strokeStyle='#f5e1ba';c.globalAlpha=power*.58;c.lineWidth=radius*.69
  const t=Math.atan2(y-cy,x-cx)
  c.beginPath();c.arc(cx,cy,Math.hypot(y-cy,x-cx),t,t+angle*dir,dir<0);c.stroke()
 }
 if(seed%5===3&&length>2400){
  const x=r()*580,y=r()*300
  c.globalAlpha=.58;c.lineWidth=.8;c.strokeStyle='#f5eee2';c.beginPath();c.moveTo(x,y)
  c.lineTo(x+107,y+37);c.stroke();fog(x+80,y+27,5,'#d9dce1',.33)
 }
 if(length>600&&(seed&1)){
  const n=Math.min(22,Math.ceil(length/1750))
  for(let j=0;j<n;j++){
   const x=870-9*j,y=118-3.1*j+.024*j*j
   fog(x,y,6,'#bd4227',.26);fog(x,y,1.8,'#f16b46',.87)
  }
 }
 c.globalCompositeOperation='source-over';c.globalAlpha=1
 const vignette=c.createRadialGradient(454,298,130,447,290,549)
 vignette.addColorStop(0,'#08070700');vignette.addColorStop(.65,'#170d0735');vignette.addColorStop(1,'#050302ec')
 c.fillStyle=vignette;c.fillRect(0,0,900,600)
 c.globalCompositeOperation='screen'
 fog(r()<.5?0:900,r()*600,95+r()*190,'#b54c25',.22*light)
 c.restore()
 const img=c.getImageData(0,0,w,h),data=img.data,grain=rng(seed^743289)
 for(let j=0;j<data.length;j+=4){
   const v=(grain()+grain()-1)*(10+light*9)
   for(let ch=0;ch<3;ch++)data[j+ch]=data[j+ch]*(1-.82*bleach)+bleach*(211-ch*3)+v
 }
 c.putImageData(img,0,0)
}
export const pad=n=>String(n).padStart(2,'0')
export function clock(s){return [Math.floor(s/3600),Math.floor(s/60)%60,Math.floor(s)%60].map(pad).join(':')}
export function stamp(p){
 const t=new Date(p.startMs+p.zone*60000)
 return t.getUTCFullYear()+'.'+pad(t.getUTCMonth()+1)+'.'+pad(t.getUTCDate())+'   '+pad(t.getUTCHours())+':'+pad(t.getUTCMinutes())
}
const fibre=new Image()
fibre.src='fibre.webp'
export const printAssets=Promise.allSettled([fibre.decode(),document.fonts.load('18px Kai','星空暗房 0123456789')])
export function paper(p,w=1800,draw=renderFilm){
 const h=w*2/3,cn=document.createElement('canvas')
 cn.width=w*1.08;cn.height=h+w*.148
 const c=cn.getContext('2d')
 c.fillStyle='#e9d6bd';c.fillRect(0,0,cn.width,cn.height)
 if(fibre.naturalWidth)c.drawImage(fibre,0,0,cn.width,cn.height)
 const g=c.createLinearGradient(0,0,cn.width,cn.height)
 g.addColorStop(0,'#39190340');g.addColorStop(.29,'#7148270b');g.addColorStop(.77,'#5f412319');g.addColorStop(1,'#371c083d')
 c.fillStyle=g;c.fillRect(0,0,cn.width,cn.height)
 const sheet=document.createElement('canvas');sheet.width=w;sheet.height=h
 draw(sheet.getContext('2d'),{...p,width:w,height:h})
 c.drawImage(sheet,.04*w,.04*w)
 c.fillStyle='#463b31';c.textBaseline='middle'
 const y=h+w*.093
 c.font=w*.034+'px Kai,serif';c.fillText(p.sample?'星空暗房　·　'+(p.stock||'A')+' 纸':stamp(p),w*.042,y)
 c.textAlign='right'
 c.fillText(clock(p.seconds),w*1.037,y)
 return cn
}
