// First-party measurements. No identity, URLs or user-entered strings in reports.
window.journey=(()=>{
 const uuid=()=>crypto.randomUUID()
 const key='ew.traffic.', idle=1800000
 const read=name=>{try{return localStorage.getItem(key+name)}catch{return null}}
 const write=(name,v)=>{try{localStorage.setItem(key+name,v)}catch{}}
 const restricted=()=>navigator.doNotTrack==='1'||navigator.globalPrivacyControl===true
 let paused=restricted()||read('off')==='1'||!crypto.randomUUID
 function channel(){
  const tag=(new URLSearchParams(location.search).get('utm_source')||'').toLowerCase()
  if(['twitter','x'].includes(tag))return 'x'
  if(['ig','instagram'].includes(tag))return 'ig'
  if(!document.referrer)return 'direct'
  try{
   const f=new URL(document.referrer)
   if(f.origin===location.origin)return 'direct'
   const h=f.hostname
   if(/(^|\.)(x\.com|twitter\.com|t\.co)$/.test(h))return 'x'
   if(/(^|\.)instagram\.com$/.test(h))return 'ig'
   if(/(^|\.)(google|bing|baidu|yahoo|yandex|duckduckgo|sogou)\./.test(h))return 'search'
   return 'other'
  }catch{return 'direct'}
 }
 let data,last=0,elapsed=0,visible=!document.hidden,path='',part=-1,queued,localVisitor
 function touch(now){
  write('last',String(now));write('trip',data.trip)
 }
 function start(now){
  if(paused||!path||path==='observatory'||!visible)return
  const visitor=read('visitor')||localVisitor||uuid()
  localVisitor=visitor
  write('visitor',visitor)
  const recent=now-Number(read('last'))<idle
  const trip=(recent&&read('trip'))||uuid()
  data={visitor,trip,channel:channel(),record:uuid(),flags:0,seconds:0,songs:[0,0,0,0,0]}
  last=now;elapsed=0;touch(now)
  markPage()
  queue()
 }
 function tick(now){
  if(!data)return
  if(visible)elapsed+=Math.min(70000,Math.max(0,now-last))
  last=now
  data.seconds=Math.min(86400,Math.floor(elapsed/1000))
 }
 function flush(){
  clearTimeout(queued)
  if(!data||paused)return
  tick(Date.now())
  if(read('off')==='1'){data=null;paused=true;return}
  if(visible)touch(last)
  if(data.seconds<3&&!data.flags&&!data.songs.some(Boolean))return
  const body=JSON.stringify(data)
  return fetch('https://earthward-api.ha9e9jn.workers.dev/api/observation',{method:'POST',headers:{'Content-Type':'application/json'},body,credentials:'omit',referrerPolicy:'strict-origin',keepalive:true}).catch(()=>{})
 }
 function queue(){clearTimeout(queued);queued=setTimeout(flush,data?.flags?450:3200)}
 function flag(n){
  if(data&&!(data.flags&(1<<n))){data.flags|=1<<n;queue()}
 }
 function markPage(){
  const index=['helm','desk','cognition','letter','bell','after'].indexOf(path)
  if(index>0)flag(index)
  if(path==='cognition'&&part>=0&&part<=8)flag(8+part)
 }
 function page(k,i){
  path=k;part=i
  const now=Date.now()
  if(k==='observatory'){
   if(data){const sent=flush();data=null;return sent}
   return
  }
  if(!data)start(now)
  else if(visible)markPage()
 }
 function setVisible(show){
  if(show===visible)return
  const now=Date.now()
  if(!show){if(data)flush();visible=false;last=now;return}
  if(now-last>=idle||Math.floor((now+28800000)/86400000)!==Math.floor((last+28800000)/86400000))data=null
  visible=true;last=now
  if(!data)start(now)
  else markPage()
 }
 document.addEventListener('visibilitychange',()=>setVisible(!document.hidden))
 window.addEventListener('pagehide',()=>setVisible(false))
 window.addEventListener('pageshow',()=>setVisible(!document.hidden))
 function rotate(){
  if(!data||!visible)return
  const day=n=>Math.floor((n+28800000)/86400000)
  if(day(last)!==day(Date.now())){
   flush()
   data=null
   start(Date.now())
  }else flush()
 }
 setInterval(rotate,60000)
 const names=['night.mp3','glass.mp3','cabin.mp3','orbits_of_solitude.mp3','where_the_stream_bends.mp3']
 // Only count audio that actually advances, once per playback, including loops.
 const audioState=new WeakMap()
 function listen(a){
  const i=names.indexOf(a.currentSrc.split('/').pop())
  if(i<0||a.paused||a.seeking)return
  let s=audioState.get(a)
  if(!s||s.i!==i||(s.t>a.duration-2&&a.currentTime<2))s={i,t:0,played:0,counted:false}
  const delta=a.currentTime-s.t
  s.t=a.currentTime
  if(data&&delta>0&&delta<1.6&&!a.muted&&a.volume>0)s.played+=delta
  if(data&&s.played>=5&&!s.counted){s.counted=true;data.songs[i]=Math.min(200,data.songs[i]+1);queue()}
  audioState.set(a,s)
 }
 document.addEventListener('timeupdate',e=>{
  const a=e.target
  if(a.tagName==='AUDIO')listen(a)
  if(a.tagName==='VIDEO'&&data&&!a.paused&&a.currentTime>0)flag(6)
 },true)
 document.addEventListener('ended',e=>{
  const a=e.target
  if(a.tagName==='AUDIO'){audioState.delete(a);return}
  if(a.tagName!=='VIDEO'||!data)return
  let seconds=0
  for(let i=0;i<a.played.length;i++)seconds+=a.played.end(i)-a.played.start(i)
  if(a.duration>0&&seconds>=.9*a.duration){flag(6);flag(7)}
 },true)
 function toggle(){
  if(restricted()||!crypto.randomUUID)return
  paused=!paused
  write('off',paused?'1':'0')
  if(paused){
   data=null;localVisitor=null
   try{for(const k of ['visitor','trip','last'])localStorage.removeItem(key+k)}catch{}
  }
 }
 return {page,helm:()=>flag(0),toggle,disabled:()=>paused,locked:()=>restricted()||!crypto.randomUUID}
})()
