// Local, fixed dialogue tree. The cockpit and the terminal use the same flight sample.
const onboard = (()=>{
 const titles={cognition:volume.title,letter:'旧邮路里回来的东西',bell:'门铃坏了三个月',after:'判断之后'}
 const questions={
   power:'飞船还剩多少能量？',flight:'我们正往哪里去？',shelf:'能给我看一段书吗？',
   earth:'地球有消息吗？',guide:'怎么观测窗外？'
 }
 const memory={}
 let pending=null,clock=null,charge=86.4,load=0,frame={},lastTick=0,root,body,panel,toggle,page='home',book='letter'
 const glyph='<svg class="echo" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" stroke-dasharray="1 4"/><g>'+Array.from({length:10},(_,i)=>'<ellipse cx="32" cy="32" rx="11" ry="23" transform="rotate('+18*i+' 32 32)"/>').join('')+'</g><circle cx="32" cy="32" r="3.3" fill="#ffd695" stroke="none"/></svg>'
 const bodyText=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 function button(action,name){
   return '<button type="button" data-query="'+action+'">'+name+'</button>'
 }
 function markup(){
   return '<aside class="onboard" aria-label="船载终端">'+
    '<button type="button" class="receiver" data-query="open" aria-controls="consolePanel" aria-expanded="false" aria-label="打开船载终端">'+glyph+
    '<span>船载终端<small><i class="cells"></i><b data-value="power"></b></small></span></button>'+
    '<section hidden id="consolePanel" aria-label="船载问答"><div class="consoleHead">'+glyph+
    '<strong>船载终端</strong><button data-query="close" aria-label="收起终端">×</button></div>'+
    '<div class="consoleBody" tabindex="-1"></div><div class="consoleFoot">'+button('home','全部问题')+
    '<span>储能　<b data-value="power"></b></span></div></section></aside>'
 }
 function pages(k){
   if(memory[k])return memory[k]
   const blocks=[];let lines=[],n=0
   const excerpt=k==='cognition'?volume.parts[0].lines.slice(0,6).map(t=>t.slice(3,-4)).join('\n'):manuscripts[k]
   for(const p of excerpt.split(/\r?\n/).filter(p=>p.trim())){
     if(lines.length&&n+p.length>124){blocks.push(lines);lines=[];n=0}
     lines.push(p);n+=p.length+11
   }
   if(lines.length)blocks.push(lines)
   return memory[k]={blocks,index:0}
 }
 function live(key){
   return '<b data-value="'+key+'"></b>'
 }
 function row(title,key){
   return '<div class="telemetry"><span>'+title+'</span>'+live(key)+'</div>'
 }
 function show(next,focus=true){
   page=next
   let response='',heading=questions[page]
   if(page==='home'){
     heading='想查些什么？'
     response='<div class="prompts">'+Object.entries(questions).map(([k,q],i)=>button(k,'<small>0'+(i+1)+'</small>'+q)).join('')+'</div>'
   }else if(page==='power'){
     response='<div class="battery">'+live('power')+'<i class="cells"></i></div>'+
      row('推进器推力','thrust')+row('雷达扫描','scan')+row('前照灯','lamps')+row('当前耗能','load')+
      '<p class="remark">降低推力，或在不需要时关闭扫描和前照灯，可以减少耗能。</p>'+button('flight','查看航行状态')
   }else if(page==='flight'){
     response='<p>我们从地球出发，正在寻找宜居星球。目的地还没确定。</p>'+
       row('驾驶模式','mode')+row('航向','heading')+row('俯仰角','pitch')+row('推进器推力','thrust')+button('power','查看剩余能量')
   }else if(page==='earth'){
     response='<p>最后一次和地球校时，是在启航前。</p><p>我查不到足以确认地球现状的记录。</p>'+
       '<p>这里倒有一段关于信件的故事。</p>'+button('letter','翻开《旧邮路里回来的东西》')
   }else if(page==='guide'){
     response='<p>飞船沿预定航线自动巡航。点正中发蓝光的屏幕靠近驾驶台。轻触左侧星图开启扫描，前窗会标出探测到的碎岩。点「量程」可以看得更远。</p><p>右侧船形图上，点船首开关前照灯，点两翼开关舷灯，点中央调节舱内亮度。滑轨调节推力。「操控」里可以切换舷窗滤光、开启网格和航迹投影。</p><p class="remark">R 开关扫描，W 和 S 调节推力，P 暂停或继续。</p>'+button('flight','看看现在的航向')
   }else if(page==='shelf'){
     heading='想看哪一份？'
     response='<div class="prompts">'+Object.keys(titles).map(k=>button(k,'《'+titles[k]+'》<em>'+(k==='cognition'||k==='after'?'全书':'第一章')+'</em>')).join('')+'</div>'
   }else if(Object.hasOwn(titles,page)){
     book=page
     const {blocks,index}=pages(book)
     heading='《'+titles[book]+'》'
     response='<div class="bookPiece">'+blocks[index].map(p=>'<p>'+bodyText(p)+'</p>').join('')+'</div>'+
       '<div class="turnPage"><button data-query="prev" '+(index?'':'disabled')+'>上一页</button><small>'+(index+1)+' / '+blocks.length+'</small><button data-query="next" '+(index+1===blocks.length?'disabled':'')+'>下一页</button></div>'+
       '<div class="turnPage">'+button('shelf','换一本')+(book==='cognition'?'<a href="/ai-cognition">全书目录</a><a href="/ai-cognition/prologue">读序幕</a>':book==='after'?'<a href="/after-judgment/contents">全书目录</a><a href="/after-judgment">读序章</a>':'<a href="'+libraryPages.href(book)+'">打开阅读页</a>')+'</div>'
   }
   body.innerHTML='<h2>'+heading+'</h2>'+response
   root.querySelector('[data-query=home]').disabled=page==='home'
   update();body.scrollTop=0
   if(focus)body.focus({preventScroll:true})
 }
 function update(){
   if(!root?.isConnected)return
   const data={power:charge.toFixed(1)+'%',thrust:Math.round((frame.thrust||0)*100)+'%',
    mode:!frame.rate?'画面暂停':frame.rate===2?'加速巡航':'自动巡航',
    heading:(frame.heading||0).toFixed(1)+'°',pitch:(frame.pitch||0).toFixed(1)+'°',
    lamps:controls.lamps?'开启':'关闭',scan:controls.scan?'开启 · ×'+controls.range:'关闭',
    load:load.toFixed(2)+'% / 分钟'}
   for(const el of root.querySelectorAll('[data-value]')){
     const v=data[el.dataset.value]
     if(el.textContent!==v)el.textContent=v
   }
   root.style.setProperty('--charge',data.power)
 }
 function sample(s){
   const now=performance.now()
   const dt=clock===null?0:(now-clock)/1000
   clock=now
   frame=s
   // Fictional reserve for this visit. Spend only active flight time.
   load=s.rate?(.06+.38*s.thrust*s.thrust+(controls.scan?.09*controls.range:0)+(controls.lamps?.14:0)+.02*controls.light):0
   charge=Math.max(0,charge-load*dt/60)
   if(charge===0)load=0
   lastTick+=dt
   if(!s.rate||lastTick>.23||(!panel.hidden&&(page==="power"||page==="flight"))){lastTick=0;update()}
 }
 function close(){
   panel.hidden=true;toggle.hidden=false
   toggle.setAttribute('aria-expanded','false')
   toggle.focus({preventScroll:true})
 }
 function open(which){
   panel.hidden=false;toggle.hidden=true;toggle.setAttribute('aria-expanded','true')
   show(which)
 }
 function mount(){
   root=document.querySelector('.onboard')
   panel=root.querySelector('#consolePanel');toggle=root.querySelector('.receiver')
   body=root.querySelector('.consoleBody')
   update()
   root.addEventListener('click',e=>{
     if(e.target.closest('.turnPage a')&&book!=='cognition'){
       const m=pages(book)
       pending={book,index:m.blocks.slice(0,m.index).reduce((n,block)=>n+block.length,0)}
       return
     }
     const q=e.target.closest('[data-query]')?.dataset.query
     if(!q)return
     if(q==='close'){close();return}
     if(q==='open'){
       open('home');return
     }
     if(q==='next'||q==='prev'){
       const m=pages(book)
       m.index=Math.max(0,Math.min(m.blocks.length-1,m.index+(q==='next'?1:-1)))
       show(book);return
     }
     show(q)
   })
 }
 document.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&root?.isConnected&&!panel.hidden&&!document.querySelector('dialog[open],.compartments[open]'))close()
 })
 function continueReading(k){
   if(pending?.book===k&&pending.index){
     const node=document.querySelectorAll('article p')[pending.index]
     if(node)scrollBy(0,node.getBoundingClientRect().top-92)
   }
   pending=null
 }
 function unmount(){clock=null;root=body=panel=toggle=null}
 document.addEventListener('visibilitychange',()=>{clock=null})
 return {mount,markup,sample,unmount,continueReading,open}
})()
