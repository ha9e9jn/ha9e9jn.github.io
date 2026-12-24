// Irregular geodesic polyhedra. Rotate about two axes, light each face
// in camera space, then project the vertices to the canopy.
function fragment(seed){
 let random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 let pts=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],faces=[]
 for(let i of [0,1])for(let j of [2,3])for(let k of [4,5])faces.push([i,j,k])
 const cache=new Map()
 function mid(a,b){
   let id=Math.min(a,b)*4096+Math.max(a,b)
   if(cache.has(id))return cache.get(id)
   const v=pts[a].map((q,i)=>q+pts[b][i]),d=Math.hypot(...v)
   const i=pts.push(v.map(q=>q/d))-1
   cache.set(id,i);return i
 }
 let small; for(let n=0;n<3;n++){ if(n===2)small=faces; faces=faces.flatMap(([a,b,c])=>{
   let i=mid(a,b),j=mid(b,c),k=mid(c,a)
   return [[a,i,k],[b,j,i],[c,k,j],[i,j,k]]
 })
 }
 const a=.58+random()*.4,b=.6+random()*.35
 pts=pts.map(([x,y,z])=>{
   const r=.93+.15*random()+.17*Math.sin(4*x+y)*Math.cos(3*z)+.14*x*y
   return [r*x,r*y*a,r*z*b]
 })
 return {pts,faces,small}
}
function rock(c,mesh,x,y,r,t,light){
 const a=Math.sin(t),b=Math.cos(t),u=Math.sin(t*.63),v=Math.cos(t*.63)
 const p=mesh.pts.map(([i,j,k])=>{
   const m=i*b-k*a,n=i*a+k*b
   return [m,j*v-n*u,j*u+n*v]
 })
 const layer=[]
 for(const f of (r<16?mesh.small:mesh.faces)){
   let [i,j,k]=f,A=p[i],B=p[j],C=p[k]
   let q=B[0]-A[0],w=B[1]-A[1],e=B[2]-A[2],l=C[0]-A[0],m=C[1]-A[1],n=C[2]-A[2]
   let nx=w*n-e*m,ny=e*l-q*n,nz=q*m-w*l
   if(nx*A[0]+ny*A[1]+nz*A[2]<0){nx=-nx;ny=-ny;nz=-nz}
   if(nz<0)continue
   const d=Math.hypot(nx,ny,nz),sun=Math.max(0,(nx*.76-ny*.59-nz*.25)/d)
   layer.push([A,B,C,A[2]+B[2]+C[2],Math.floor(6+sun*125+(6+light)*nz/d)])
 }
 c.save();c.translate(x,y);c.scale(r,r);c.lineWidth=.45/r
 for(let [A,B,C,z,j] of layer.sort((a,b)=>a[3]-b[3])){
    c.beginPath();c.moveTo(A[0],A[1]);c.lineTo(B[0],B[1]);c.lineTo(C[0],C[1]);c.closePath()
    c.fillStyle=c.strokeStyle='rgb('+j+','+Math.floor(j*.94+3)+','+Math.floor(j*.9+8)+')'
    c.fill();c.stroke()
 }
 c.restore()
}
// Dust moves past the eye along the ship's axis. Project onto the canopy
// and clip there so that near particles disappear behind the instrument panel.
function cruise(canvas,monitor,mode,sample){
 const screen=monitor.getContext('2d')
 monitor.width=800;monitor.height=348
 screen.scale(2,2)
 let travel=0,rate=mode?(mode===2?2.6:1)*controls.trim:0
 const bodies=Array.from({length:13},(_,i)=>fragment(i*404045+197))
 const scope=createScope()
 const gate=document.createElement('canvas').getContext('2d')
 function debris(roll,driftX,driftY){
    const cos=Math.cos(roll),sin=Math.sin(roll)
    const hits=[]
    const unit=Math.min(w,h*1.4)*.76
    for(let i=0;i<bodies.length;i++){
      const z=1-((travel/26+i*.61803398875+.62)%1)
      const sign=i%2?-1:1
      const side=sign*(.052+.036*(1+Math.sin(i*23.61)))
      const elev=(.008+.054*Math.sin(i*11.32+.81))
      const x=cx+w*side/z,y=cy+h*elev/z
      const r=unit*(i%3===0?.0062:.0026)/z
      const viewX=cx+driftX+(x-cx)*cos+(y-cy)*sin
      const viewY=cy+driftY-(x-cx)*sin+(y-cy)*cos
      if(viewX<-r||viewX>w+r||viewY<-r||viewY>h*.73+r)continue
      c.globalAlpha=Math.min(1,(1-z)*4)
      const light=controls.lamps?126*(1-z)*Math.max(0,1-Math.hypot((viewX-cx)/w,(viewY-cy)/h)*1.48):0
      rock(c,bodies[i],x,y,r,travel*(.13+(i%4)*.08)+i*3.89,light)
      if(controls.scan&&z<controls.range*.28&&gate.isPointInPath(mask,viewX,viewY)){
        const px=(viewX-cx)/(w*.5),py=(viewY-cy)/(h*.22)
        const d=Math.max(1,Math.hypot(px,py))
        hits.push({x:px/d,y:py/d,z})
        c.beginPath();c.arc(x,y,r+7+1.6*Math.sin(travel*3),0,Math.PI*2)
        c.strokeStyle='#8dddd3ba';c.lineWidth=1;c.stroke()
        c.fillStyle='#adddd7';c.font='12px monospace'
        c.fillText('R'+String(i+1).padStart(2,'0'),x+r+10,y-3)
      }
    }
    c.globalAlpha=1
    scope(elapsed,hits)
 }

 const c=canvas.getContext('2d'),reduce=matchMedia('(prefers-reduced-motion:reduce)')
 if(!c)return ()=>{}
 let w,h,s,cx,cy,stars,mask,raf,previous=0,elapsed=0,portrait
 function resize(){
   const ratio=Math.min(devicePixelRatio||1,1.7)
   w=canvas.clientWidth; h=canvas.clientHeight
   canvas.width=w*ratio;canvas.height=h*ratio
   c.setTransform(ratio,0,0,ratio,0,0)
   portrait=matchMedia('(max-aspect-ratio:24/25)').matches
   cx=w*.49;cy=h*(portrait?.314:.261)
   s=Math.min(1.1,Math.max(.52,h/1220))
   // These contours follow the glass inside each rim, excluding the chair, brass compass and orchid.
   const path=portrait?
    'M 0 467 Q 18 229 452 229 C 703 228 924 270 941 475 L 941 596 Q 861 515 793 567 L 765 606 L 708 608 L 680 673 L 712 694 C 635 703 637 807 704 795 L 677 838 L 749 844 L 750 852 H 230 Q 164 850 122 821 L 56 809 Q 3 754 0 686Z':
    'M 34 190 Q 111 31 462 30 Q 1040 5 1395 58 L 1394 98 L 1332 87 L 1285 144 L 1290 180 L 1340 173 L 1346 216 C 1248 190 1160 359 1291 354 L 1338 351 L 1260 371 L 1246 422 Q 1128 430 950 427 H 520 Q 370 427 227 379 L 223 317 Q 214 204 112 215 L 90 202Z'
   mask=new Path2D()
   mask.addPath(new Path2D(path),new DOMMatrix().scale(w/(portrait?941:1672),h/(portrait?1672:941)))
   stars=Array.from({length:Math.max(600,Math.min(2200,w*h/515))},()=>{
     const z=.025+Math.random()*.975
     return {x:(Math.random()-.5)*w*1.08,y:(Math.random()-.5)*h*.84,
      z,lum:.3+.68*Math.random(),r:.38+Math.random()**4*.93,
      tint:['#ffe4c4','#b2cfea','#f3fbff','#cedee8'][Math.random()*4|0]}
   })
 }
 function draw(t){
   if(mode)raf=requestAnimationFrame(draw)
   if(mode&&t-previous<20)return
   const dt=Math.min(.06,(t-previous)*.001)
   previous=t
   const v=controls
   if(mode){rate+=((mode===2?2.6:1)*v.trim-rate)*(1-Math.exp(-dt*5));elapsed+=dt;travel+=dt*rate}
   const roll=.105*Math.sin(travel*.53)+.03*Math.sin(travel*1.6)
   const pitch=1.6+2.6*Math.sin(travel*.57),heading=87.4+2.8*Math.sin(travel*.32+.7)
   const state={roll,pitch,heading,rate:mode,thrust:mode?rate:0,auto:true}
   drawInstruments(screen,elapsed,state)
   const large=document.querySelector('dialog[open] #instrumentCopy')
   if(large)large.getContext('2d').drawImage(monitor,0,0)
   sample(state)
   const driftX=w*(.004*(heading-87.4)),driftY=-.005*h*pitch
   c.clearRect(0,0,w,h)
   c.save();c.clip(mask)
   c.lineCap='round'
   if(v.filter){c.fillStyle=v.filter===1?'#11498740':'#bd621430';c.fillRect(0,0,w,h)}
   if(v.lamps){
     let g=c.createRadialGradient(cx,h*(portrait?.53:.47),0,cx,h*(portrait?.53:.47),h*.33)
     g.addColorStop(0,'#a4d8fc4e');g.addColorStop(1,'#a4d8fc00')
     c.fillStyle=g;c.fillRect(0,0,w,h)
   }
   const pulse=mode?Math.pow(Math.max(0,Math.cos(elapsed*2.34)),8):0
   if(v.beacons){
     canvas.closest('.bridge').style.setProperty('--flash',pulse.toFixed(2))
     c.fillStyle='rgba(219,132,61,'+(.025+.19*pulse)+')'
     for(let edge of [w*(portrait?.025:.15),w*(portrait?.768:.73)]){
       const g=c.createRadialGradient(edge,h*(portrait?.445:.39),0,edge,h*(portrait?.445:.39),w*.13)
       g.addColorStop(0,c.fillStyle);g.addColorStop(1,'rgba(219,132,61,0)')
       c.save();c.fillStyle=g;c.fillRect(edge-w*.13,0,w*.26,h);c.restore()
     }
   }
   c.save()
   c.translate(cx+driftX,cy+driftY);c.rotate(-roll);c.translate(-cx,-cy)
   if(v.grid){
     c.strokeStyle='#89d6cf42';c.lineWidth=.8;c.beginPath()
     for(let n=-10;n<=10;n++){
       c.moveTo(cx+n*w*.09,-h);c.lineTo(cx+n*w*.09,h*1.4)
       c.moveTo(-w,cy+n*h*.09);c.lineTo(w*2,cy+n*h*.09)
     }
     c.stroke()
   }
   if(v.reticle){
     c.strokeStyle='#bce4dfb5';c.lineWidth=1.3;c.beginPath();c.arc(cx,cy,14,0,Math.PI*2)
     c.moveTo(cx-40,cy);c.lineTo(cx-8,cy);c.moveTo(cx+40,cy);c.lineTo(cx+8,cy)
     c.moveTo(cx,cy-28);c.lineTo(cx,cy-10);c.stroke()
   }
   if(v.charts){
      c.save();c.strokeStyle='#ffcb86ad';c.lineWidth=1.4;c.setLineDash([3,6])
      c.beginPath();c.moveTo(cx,cy);c.quadraticCurveTo(cx+w*.17,cy+h*.16,w,h*.12);c.stroke();c.restore()
   }
   for(const p of stars){
     if(mode)p.z-=dt*.115*rate
     if(p.z<.024)p.z+=.976
     let dx=p.x/p.z,dy=p.y/p.z,x=cx+dx,y=cy+dy
     if(x<0||x>w||y<0||y>h*.72)continue
     c.globalAlpha=Math.min(1,p.lum*1.48)*Math.min(1,(1-p.z)*7)*Math.min(1,.32/p.z+.31)
     c.strokeStyle=p.tint;c.lineWidth=p.r*s*(1.18+.36/p.z)
     const trail=(mode?.0048*rate:.00005)/p.z
     c.beginPath();c.moveTo(x-dx*trail,y-dy*trail);c.lineTo(x,y);c.stroke()
   }
   debris(roll,driftX,driftY)
   c.restore()
   c.restore()
 }
 function start(){
   cancelAnimationFrame(raf)
   if(document.hidden)return
   if(w!==canvas.clientWidth||h!==canvas.clientHeight||portrait!==matchMedia('(max-aspect-ratio:24/25)').matches)resize()
   previous=performance.now()-32
   draw(performance.now())
 }
 const observer=new ResizeObserver(start);observer.observe(canvas)
 function change(n){if(!mode&&n)rate=controls.trim*(n===2?2.6:1);mode=n;start()}
 const preference=()=>change(reduce.matches?0:1)
 reduce.addEventListener('change',preference);document.addEventListener('visibilitychange',start)
 const stop=()=>{cancelAnimationFrame(raf);observer.disconnect();reduce.removeEventListener('change',preference);document.removeEventListener('visibilitychange',start)}
 stop.setMode=change
 start()
 return stop
}
