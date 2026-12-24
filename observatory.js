function mountObservatory(stage,pending){
 const j=window.journey
 stage.innerHTML=`<section class="station" aria-labelledby="station-title">
 <div class="skyhead"><header><a href="/"><img src="/mark.svg" alt="" width="34" height="34">地球方向</a><a href="/">返回驾驶室</a></header>
 <div class="skytitle"><h1 id="station-title">航行观测室</h1><button type="button" id="renew"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10A8.4 8.4 0 1 0 20 15M20 4v6h-6"/></svg>刷新</button></div></div>
 <div class="skybody">
 <div id="readings" aria-live="polite"><p class="quiet">正在读取航行记录…</p></div>
 <details class="skyhelp"><summary>统计说明与隐私设置</summary>
 <p>观测室向所有人开放。以北京时间分日。页面在前台停留满 3 秒，或有舱内探索、打开作品等活动时计入。访客按浏览器随机标识估算。换设备或清除网站数据可能重复计数。相隔 30 分钟再来计为新一次访问。停留时间只计算网页在前台的时段。直接查看本页不计入来访。</p>
 <p>作品按打开过的浏览器去重，篇章数字只表示打开。音乐播放满 5 秒计一次，含舱内自动播放。短片播放到结束且实际播放覆盖至少九成片长才计为看完。</p>
 <p>本站用本地存储区分浏览器，统计库保存随机标识的摘要、日期、来源分类、国家或地区、停留秒数与作品互动计数。统计库不保存姓名、IP 地址、完整来源网址或阅读原文。来源和地区分别按访客去重，同一访客可能经多个渠道来访。仅列出至少 5 位访客的分类。</p>
 <button type="button" id="measure"></button></details></div></section>`
 const root=stage.querySelector('.station'),out=root.querySelector('#readings'),renew=root.querySelector('#renew'),control=root.querySelector('#measure')
 function option(){
  control.textContent=j?.locked()?'已遵从浏览器的隐私设置':j?.disabled()?'允许统计此浏览器':'停止统计此浏览器'
  control.disabled=!j||j.locked()
 }
 control.onclick=()=>{j.toggle();option()};option()
 const n=v=>Number(v).toLocaleString('zh-CN')
 const metric=(label,val)=>'<div><dt>'+label+'</dt><dd>'+val+'</dd></div>'
 const bars=rows=>{
  if(!rows.length)return '<p class="quiet">单项达到 5 位访客后显示</p>'
  const high=Math.max(1,...rows.map(r=>r[1]))
  return rows.map(([title,count,href])=>'<div class="reading"><div>'+(href?'<a href="'+libraryPages.href(href)+'">'+title+'</a>':'<span>'+title+'</span>')+'<b>'+n(count)+'</b></div><div class="beam"><i style="width:'+100*count/high+'%"></i></div></div>').join('')
 }
 const panel=(title,unit,body)=>'<section class="orbitblock"><div class="skylabel"><h2>'+title+'</h2><small>'+unit+'</small></div>'+body+'</section>'
 const duration=t=>t>=60?Math.floor(t/60)+' 分 '+t%60+' 秒':t+' 秒'
 const regionName=code=>{
  if(!/^[A-Z]{2}$/.test(code))return '其他'
  try{return new Intl.DisplayNames(['zh-CN'],{type:'region'}).of(code)}catch{return code}
 }
 function paint({total:t,days,returning,channels,regions}){
  const sites={x:'X',ig:'Instagram',direct:'直接访问或来源未知',other:'其他网站',search:'搜索引擎'}
  const high=Math.max(1,...days.map(d=>d.n))
  const chart=days.map(({day,n:v},i)=>{
   const known=t.first&&day>=t.first
   return '<div class="skyday"><div class="measure"><span style="bottom:'+v/high*100+'%">'+(known?n(v):'—')+'</span><i style="height:'+v/high*100+'%"></i></div><small>'+(i===6?'今天':i===5?'昨天':day.slice(5).replace('-','/'))+'</small></div>'
  }).join('')
  const films=[['开始播放',t.film,'film'],['看完短片',t.finish,'film']]
  const writing=[['AI认知战',t.book,'cognition'],['旧邮路里回来的东西',t.letter,'letter'],['门铃坏了三个月',t.bell,'bell'],['我们凭什么说一件事情已经结束',t.after,'after']]
  const songs=[['我以为我还来得及 · 夜班车',t.night,'music'],['Through the Viewing Glass',t.glass],['A Measure of Solitude',t.cabin],['Orbits of Solitude',t.orbits],['Where the Stream Bends',t.bends]].sort((a,b)=>b[1]-a[1])
  const chapters=volume.parts.map((p,i)=>[p.tag,t['part'+i],'cognition/'+i])
  out.innerHTML='<div class="skyline"><span>'+(t.first?'自 '+t.first.replaceAll('-','.')+' 起':'尚无来访记录')+'</span><span>北京时间 · '+days[6].day.replaceAll('-','.')+'</span></div>'+
  '<dl class="six">'+metric('累计访客',n(t.visitors))+metric('累计访问',n(t.visits))+metric('再次来访',n(returning))+metric('平均停留',t.visits?duration(Math.round(t.seconds/t.visits)):'—')+'</dl>'+
  '<div class="skygrid">'+panel('近七日来访','每日访客 · 估算','<div class="skyweek">'+chart+'</div>')+
  panel('舱内探索','累计访客',bars([['靠近驾驶台',t.helm],['进入工作台',t.desk,'desk']]))+
  panel('文字','累计访客',bars(writing))+panel('音乐','播放次数',bars(songs))+
  panel('AI认知战','各篇访客','<div class="parts">'+bars(chapters)+'</div>')+
  panel('楼下的上来了','累计访客',bars(films)+'<p class="screenratio">看完比例　'+(t.film?Math.round(t.finish/t.film*100)+'%':'—')+'</p>')+
  panel('来访渠道','累计访客',bars(channels.map(c=>[sites[c.name]||'其他',c.n])))+
  panel('国家和地区','累计访客',bars(regions.map(c=>[regionName(c.name),c.n])))+'</div>'
 }
 async function load(){
  renew.disabled=true
  try{
   await pending
   if(!root.isConnected)return
   const response=await fetch('https://earthward-api.ha9e9jn.workers.dev/api/sky',{cache:'no-store',signal:AbortSignal.timeout(12000)})
   if(!response.ok)throw new Error()
   const res=await response.json()
   if(root.isConnected)paint(res)
  }catch{out.innerHTML='<p class="quiet" role="alert">暂时无法读取记录，请稍后刷新。</p>'}
  finally{renew.disabled=false}
 }
 renew.onclick=load
 load()
}
