(()=>{
const $=q=>document.querySelector(q), stage=$('#stage'),song=$('#song'),mini=$('#mini'),drawer=$('#drawer')
const cabin=$('#cabin')
cabin.volume=.24
const icons={
 sound:'<path d="M2 11v2M6 7v10M10 3v18M14 8v8M18 5v14M22 10v4"/>',
 list:'<path d="M8 5h13M8 12h13M8 19h13M3 5h.7M3 12h.7M3 19h.7"/>',
 mail:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="m3 6 9 7 9-7"/>',
 book:'<path d="M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15"/>',
 play:'<path fill="currentColor" stroke="none" d="M6 3v18l15-9z"/>',
 pause:'<path stroke-width="4" d="M8 5v14m8-14v14"/>',
 music:'<path d="M8 17V5l13-2v12M8 9l13-2"/><ellipse cx="5" cy="18" rx="3" ry="2.6"/><ellipse cx="18" cy="16" rx="3" ry="2.6"/>',
 film:'<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 9h20M6 4l3 5m4-5 3 5"/>',
 close:'<path d="M6 6l12 12M6 18 18 6"/>',
 orbit:'<circle cx="12" cy="12" r="7"/><ellipse cx="12" cy="12" rx="12" ry="4" transform="rotate(-36 12 12)"/>',
 home:'<path d="M2 10l10-8 10 8v10H2zM9 20v-7h6v7"/>',
 theme:'<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/>',
 mark:'<path d="M5 3h14v18l-7-5-7 5z"/>',
 link:'<path d="m9 15 6-6m-4-2 2.5-2.5a4.3 4.3 0 0 1 6 6L17 13m-4 4-2.5 2.5a4.3 4.3 0 1 1-6-6L7 11"/>',
 back:'<path d="M5 9a8 8 0 1 1 0 7M5 4v5h5"/><text x="7" y="16" fill="currentColor" stroke="none" font-size="9">10</text>',
 next:'<path d="M19 9a8 8 0 1 0 0 7M19 4v5h-5"/><text x="7" y="16" fill="currentColor" stroke="none" font-size="9">10</text>'
}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24">'+icons[k]+'</svg>'
const works={
 cognition:[volume.title,'书籍',volume.sub,'全书','book'],
 sixthFloor:['六楼，到了','小说','完整初稿','全 34 节','book'],
 oldWorld1:['旧世界不肯熄灭','小说','第一卷　相信','第 1–84 章','book'],
 mondayEight:['星期一早上八点','小说','短篇小说','全 17 节与尾声','book'],
 worldEcho:['世界残响事务所','小说','第一卷《今天正常营业》　第二卷《暂停以后》','第 1–24 章','book'],
 odyssey:['《奥德赛》：这样也好，不必太好','影评','定稿','单篇','book'],
 letter:['旧邮路里回来的东西','小说','世界残响 · 未寄之信','第一章','mail','未寄之信'],
 music:['我以为我还来得及','歌曲','夜班车','03:36','music','夜班车'],
 film:['楼下的上来了','短片','','00:38','film','楼下的上来了'],
 alsoRight:['它也说我没错','短片','','00:38','film','它也说我没错'],
 iGotIt:['I Got It（我懂了）','短片','','00:25','film','I Got It（我懂了）'],
 bell:['门铃坏了三个月','小说','世界残响事务所 · 今天正常营业','第一章','book'],
 after:['判断之后','书籍','行动如何结束，现实如何继续','序章、22 章与后记','book']
}
const featured=['cognition','sixthFloor','oldWorld1','mondayEight','worldEcho','odyssey','letter','music','film','alsoRight','iGotIt','bell','after']
let chosen='letter',current='',cachedTime=0,timer,persistTimer
function saved(key,value){try{if(value===undefined)return localStorage.getItem('ew1'+key);localStorage.setItem('ew1'+key,value)}catch{}}
function toast(s){clearTimeout(timer);let el=$('#toast');el.innerText=s;el.style.opacity=1;timer=setTimeout(()=>el.style.opacity=0,2400)}
const act=(id,txt,pic,cl='action',inside='')=>'<button type="button" data-do="'+id+'" class="'+cl+'" aria-label="'+txt+'" title="'+txt+'">'+(pic?icon(pic):'')+inside+'</button>'
const library=act('catalog','全部作品','list','action','全部作品')
const cabinSwitch='<button type="button" class="action ambience" data-do="ambience" aria-label="舱内音乐">'+icon('sound')+'<span>舱内音乐</span></button>'
function syncCabin(){
 const radioKey=$('.radioKey')
 if(radioKey){
   radioKey.innerHTML=icon(cabin.paused?'play':'pause')
   radioKey.removeAttribute('title')
   radioKey.setAttribute('aria-label',cabin.paused?'播放舱内音乐':'暂停舱内音乐')
 }
 document.querySelectorAll('.ambience').forEach(b=>{
  b.setAttribute('aria-pressed',String(!cabin.paused))
  if(current!=='bridge')b.title='舱内音乐'
  b.querySelector('span').textContent=(cabin.paused||current==='bridge')?'舱内音乐':'正在播放'
 })
}
const tracks=[
 {title:'A Measure of Solitude',file:'cabin.mp3',seconds:176},
 {title:'Through the Viewing Glass',file:'glass.mp3',seconds:176},
 {title:'Orbits of Solitude',file:'orbits_of_solitude.mp3',seconds:179},
 {title:'Where the Stream Bends',file:'where_the_stream_bends.mp3',seconds:174}
]
let track=1,stopCruise,waiting=false,attempted=false
let flightMode=matchMedia('(prefers-reduced-motion:reduce)').matches?0:1
function bridge(){
 return `<section class="bridge" aria-label="地球方向 · 驾驶室">
 <button type="button" class="archiveMark" data-do="catalog" aria-haspopup="dialog" aria-controls="drawer" aria-label="地球方向 · 从地球带来的文字、音乐和影像 · 全部作品">
   <img src="/mark.svg" alt="" width="46" height="46">
   <span>地球方向<small>从地球带来的文字、音乐和影像</small></span>
 </button>
 <div class="passage">
   <picture><source media="(max-aspect-ratio:24/25)" srcset="/passage-tall.webp"><img fetchpriority="high" src="/passage.webp" alt="星系在舷窗前展开。空座椅上摊着一本相册，海边的人影已经模糊。搪瓷杯、罗盘、橘子和小地球仪旁，卷曲的叶片间垂着几盏发光的花。"></picture>
   <canvas class="outside" aria-hidden="true"></canvas>
   <button type="button" class="approach" data-do="approach" aria-label="靠近驾驶台" aria-controls="helmDeck"></button>
   <button type="button" class="relic album" data-melody="3" aria-label="相册 · Where the Stream Bends"></button>
   <button type="button" class="relic flora" data-melody="2" aria-label="花朵 · Orbits of Solitude"><i></i><i></i><i></i></button>
   <button type="button" class="relic compass" data-do="window" aria-label="罗盘 · 航行状态"></button>
   <button type="button" class="relic globe" data-do="earth" aria-label="地球仪 · 地球有消息吗？"></button>
 </div>
 ${helm()}${compartments()}${onboard.markup()}
 <button class="viewpoint" type="button" data-do="approach" aria-label="返回座舱"><svg viewBox="0 0 28 20" aria-hidden="true"><path d="M2 16 14 7l12 9 M7 8l7-5 7 5"/></svg><span>返回座舱</span></button>
 <div class="radio">${act('radio','播放舱内音乐','play','radioKey')}<button class="action ambience" aria-label="舱内音乐" data-do="ambience"><span>舱内音乐</span></button></div></section>`
}
function approach(){
 const vessel=$('.bridge')
 const near=vessel.classList.toggle('atHelm')
 if(near)window.journey?.helm()
 $('.deckFace').inert=!near
 $('.passage').inert=near
 if(!$('#consolePanel').hidden)$('.consoleHead button').click()
 const focus=near?$('.viewpoint'):$('.approach')
 focus.focus({preventScroll:true})
 displayCue('',0)
}
function frameCabin(){
 const room=$('.passage')
 if(!room)return
 const portrait=matchMedia('(max-aspect-ratio:24/25)').matches
 const front=$('.bridge').clientHeight-$('.deckFace').offsetHeight
 const depth=room.offsetHeight
 const lip=portrait?.559:.552
 const sky=portrait?.131:.018
 const push=Math.max(portrait?1.4:1.25,front/((lip-sky)*depth))
 room.style.setProperty('--push',push)
 room.style.setProperty('--landing',(front-lip*depth*push)+'px')
}
window.addEventListener('resize',frameCabin)
window.visualViewport?.addEventListener('resize',frameCabin)
document.addEventListener('click',e=>{
 const obj=e.target.closest('[data-melody]')
 if(!obj)return
 const index=Number(obj.dataset.melody)
 playTune(index)
 displayCue((cabin.paused?'暂停 · ':'♪  ')+tracks[index].title,2700)
})
document.addEventListener('click',e=>{
 const nav=$('.compartments')
 if(nav?.open&&(!nav.contains(e.target)||e.target.closest('a,button')))nav.open=false
})
document.addEventListener('keydown',e=>{
 const nav=$('.compartments')
 if(nav?.open&&e.key==='Escape'){nav.open=false;nav.querySelector('summary').focus()}
})
function startMusic(){
 waiting=false
 cabin.play().catch(e=>{
   if(e.name==='AbortError')return
   waiting=e.name==='NotAllowedError'
   if(!waiting)toast('音乐未能载入，请再试一次')
   syncCabin()
 })
}
function radio(){
 waiting=false
 if(!cabin.paused)cabin.pause()
 else {song.pause();startMusic()}
}
function autoMusic(){
 if(attempted||current!=='bridge')return
 attempted=true
 if(song.paused&&cabin.paused)startMusic()
}
// The user's very first gesture can unlock sound without a blocking entry screen.
document.addEventListener('click',e=>{
 if(!waiting||!song.paused||!cabin.paused||!['bridge','desk','letter','bell','after','cognition','sixthFloor','oldWorld1','mondayEight','worldEcho','odyssey'].includes(current))return
 if(e.target.closest('[data-melody],[data-do="radio"],[data-tune],[data-do="toggle"],[href="/upstairs"],[href="/night-bus"]'))return
 startMusic()
},true)

function showMusic(){
 drawer.innerHTML='<div class="bar"><h2>舱内音乐</h2>'+act('close','关闭','close','circle')+'</div><div class="tunes">'+tracks.map(({title:name,seconds},i)=>'<button class="track" data-tune="'+i+'"><span class="circle"></span><span>'+name+'<small>纯音乐　/　'+time(seconds)+'</small></span></button>').join('')+'</div><label class="mix">音量<input type="range" id="vol" aria-label="配乐音量" min="0" max="1" step=".01" value="'+cabin.volume+'"></label><label class="mix"><span id="elapsed">00:00</span><input type="range" id="pos" aria-label="配乐进度" min="0" max="'+tracks[track].seconds+'" step=".1" value="0"></label><div class="bar"><label class="tiny"><input type="checkbox" id="repeat" '+(cabin.loop?'checked':'')+'>单曲循环</label><span class="tiny" id="order"></span>'+act('close','收起','','tiny','收起')+'</div><p class="sub" id="notice"></p>'
 drawer.showModal()
 $('#vol').oninput=e=>cabin.volume=+e.target.value
 $('#pos').oninput=e=>{if(cabin.readyState)cabin.currentTime=+e.target.value}
 const order=()=>$('#order').textContent=cabin.loop?'':'列表循环'
 $('#repeat').onchange=e=>{cabin.loop=e.target.checked;order()}
 order()
 updateTracks()
}
function updateTracks(){
 syncCabin()
 document.querySelectorAll('.track').forEach((b,i)=>{
  const active=i===track&&!cabin.paused
  b.querySelector('.circle').innerHTML=icon(active?'pause':'play')
  b.setAttribute('aria-pressed',String(active))
  b.setAttribute('aria-label',(active?'暂停 ':'播放 ')+tracks[i].title)
 })
 seekCabin()
}
function seekCabin(){if($('#pos')){$('#pos').max=(Number.isFinite(cabin.duration)?cabin.duration:tracks[track].seconds);$('#pos').disabled=!cabin.readyState;$('#pos').value=cabin.currentTime;$('#elapsed').textContent=time(cabin.currentTime)}}
cabin.ontimeupdate=cabin.onloadedmetadata=seekCabin
cabin.onpause=cabin.onplay=updateTracks
cabin.onended=()=>{
 if(!cabin.loop&&cabin.ended&&song.paused&&!isFilm(current))playTune((track+1)%tracks.length)
 else updateTracks()
}
function playTune(i){
 waiting=false
 if(i===track&&!cabin.paused){cabin.pause();return}
 song.pause()
 if(i!==track){cabin.pause();track=i;cabin.src='/'+tracks[i].file}
 if($('#notice'))$('#notice').textContent=''
 startMusic()
}

const top=extra=>'<header><a class="action" href="/#desk">'+icon('home')+'工作台</a><div class="tools">'+extra+act('copy','复制作品链接','link')+library+'</div></header>'
function orbitSeal(){
 const paths=Array.from({length:26},(_,i)=>'<ellipse rx="76" ry="31" transform="rotate('+(i*6.92)+') translate(12 0)"/>').join('')
 return '<svg viewBox="-92 -92 184 184" aria-hidden="true">'+paths+'<circle r="4"/></svg>'
}
const sceneImages=['letter','music','film']
const films={film:{src:'/film.mp4',poster:'/poster.jpg'},alsoRight:{src:'/also_right.mp4',poster:'/poster_also_right.jpg'},iGotIt:{src:'/i_got_it.mp4',poster:'/poster_i_got_it.jpg'}}
const isFilm=k=>Object.hasOwn(films,k)
const deskBook=(title,sub)=>'<div aria-hidden="true" class="bookDesk"><div class="bound"><div class="jacket"><div>'+title+'</div><small>'+sub+'</small>'+orbitSeal()+'</div></div></div>'
function deskScene(){
 if(sceneImages.includes(chosen)||isFilm(chosen))return '<img src="/'+(isFilm(chosen)?'film':chosen)+'.webp" class="scene" alt="">'
 if(chosen==='cognition')return deskBook(volume.title,volume.sub)
 return deskBook(works[chosen][0],works[chosen][2]||works[chosen][1])
}
function desk(){
 const [t,type,more,sub,pic]=works[chosen],music=chosen==='music'
 return '<section class="home" data-id="'+chosen+'">'+deskScene()+'<div class="veil"></div><header><a class="brand" href="/" aria-label="返回驾驶室" title="返回驾驶室"><img src="/mark.svg" alt=""><span>地球方向<small class="backBridge">‹ 返回驾驶室</small></span></a><nav>'+cabinSwitch+act("window","航行状态","orbit","action",'<span class="optional">航行状态</span>')+library+'</nav></header>'+
 '<div class="lead"><div class="meta">'+type+'　/　'+(more||sub)+'</div><h1>'+t+'</h1><div class="row" style="gap:22px">'+
 (music?act("toggle","播放歌曲","play","open playButton","播放歌曲")+'<a class="tiny" href="/night-bus">单曲页</a>':'<a class="open" href="'+libraryPages.href(chosen)+'">'+(isFilm(chosen)?icon('play')+'观看短片':icon('book')+(chosen==='cognition'||chosen==='after'?'翻开全书':chosen==='odyssey'?'阅读全文':'阅读第一章'))+'</a>')+
 '</div></div><a class="focus" href="'+libraryPages.href(chosen)+'" aria-label="打开'+t+'"></a><div class="dock" role="tablist" aria-label="桌上作品">'+
 featured.map(k=>'<button role="tab" aria-label="'+works[k][0]+'" aria-selected="'+(k===chosen)+'" data-pick="'+k+'">'+icon(works[k][4])+'<span><small>'+works[k][1]+'　/　'+works[k][3]+'</small><b>'+(k==='letter'?works[k][5]:k==='music'?'夜班车':works[k][0])+'</b></span></button>').join('')+'</div></section>'
}
function showDrawer(mode,open=true){
 let c=mode==='catalog'
 drawer.innerHTML='<div class="bar"><h2>'+(c?'全部作品':'航行状态')+'</h2>'+act('close','关闭','close','circle')+'</div>'+
 (c?'<div class="catalog">'+Object.entries(works).map(([k,[t,type,more,sub,pic]])=>'<a href="'+libraryPages.href(k)+'">'+icon(pic)+'<span><small>'+type+'　/　'+[more,sub].filter(Boolean).join('　')+'</small><b>'+t+'</b></span></a>').join('')+'</div>':
 '<svg class="orbit" viewBox="0 0 360 158" aria-hidden="true"><path d="M0 115Q124 142 242 84T360 19" stroke="#999" stroke-width="1" stroke-dasharray="2 6"/><circle cx="191" cy="106" r="4" fill="#edc499" stroke="none"/><circle cx="191" cy="106" r="14" stroke="#92806e" stroke-width=".6"/><path d="M40 85a28 28 0 1 1 0 55A21 28 0 1 0 40 85" fill="#dcdad0" stroke="none"/></svg><div class="lines"><p>出发地<span>地球</span></p><p>航行任务<span>寻找宜居星球</span></p><p>返航计划<span>无</span></p><p>最近一次与地球校时<span>启航前</span></p></div>')
 if(!c){
   const source=$('.instruments canvas')
   if(source){
     const copy=document.createElement('canvas')
     copy.id='instrumentCopy';copy.width=source.width;copy.height=source.height
     copy.setAttribute('aria-label','航向、姿态和推力放大显示')
     drawer.querySelector('.orbit').replaceWith(copy)
     copy.getContext('2d').drawImage(source,0,0)
   }
   drawer.insertAdjacentHTML('beforeend','<div class="modes" role="group" aria-label="巡航画面">'+[0,1,2].map(i=>'<button data-speed="'+i+'" aria-pressed="'+(flightMode===i)+'">'+['静止','巡航','加速'][i]+'</button>').join('')+'</div>')
 }
 if(open)drawer.showModal()
}
// Book routes use stable part numbers. Bookmarks use paragraphs, independent of font size.
const allVolumes={cognition:volume,...(typeof rcVolumes!=='undefined'?rcVolumes:{})}
const isBookId=k=>Object.hasOwn(allVolumes,k)
const bookKey=(bookId,kind)=>bookId==='cognition'?kind:(kind+'_'+bookId)
const bookLink=(bookId,part,at='')=>libraryPages.href(bookId+'/'+part,at)
function bookRoute(){
 const {id,target}=libraryPages.current()
 const slash=id.indexOf('/')
 if(slash>0){
  const bookId=id.slice(0,slash)
  if(isBookId(bookId))return {bookId,part:Number(id.slice(slash+1)),target}
 }
 return {bookId:isBookId(id)?id:'cognition',part:-1,target:''}
}
function savedPlace(bookId,key){
 const vol=allVolumes[bookId]
 let place=saved(bookKey(bookId,key))||''
 if(!place&&bookId==='after'&&key==='bookPin'&&Number(saved('markafter'))>0)place='0/p'+(Number(saved('markafter'))-1)
 if(key==='bookLast'&&place===saved(bookKey(bookId,'bookPin')))return ''
 const m=place.match(/^(\d+)\/(p\d{1,4})$/)
 if(!m)return ''
 const i=Number(m[1])
 if(!vol.parts[i])return ''
 return '<a href="'+bookLink(bookId,i,m[2])+'">'+(key==='bookPin'?'回到书签':'继续阅读')+' · '+vol.parts[i].tag+'</a>'
}
function bookTocRow(bookId,p,i){
 return '<a href="'+bookLink(bookId,i)+'">'+(p.title?'<small>'+p.tag+'</small><span>'+p.title+'</span>':'<span>'+p.tag+'</span>')+'<i aria-hidden="true">↗</i></a>'
}
function bookIndex(bookId){
 const vol=allVolumes[bookId]
 const startLabel=bookId==='cognition'?'从序幕读起　→':'从头读起　→'
 const preface=vol.intro&&vol.intro.length?'<details class="preface"><summary>'+vol.intro[0]+'</summary>'+vol.intro.slice(1).map(t=>'<p>'+t+'</p>').join('')+'</details>':''
 const toc=vol.sections&&vol.sections.length
  ?vol.sections.map(sec=>'<h3 class="tocPart">'+sec.title+'</h3><nav aria-label="'+sec.title+'" class="booklist">'+vol.parts.slice(sec.start,sec.end).map((p,idx)=>bookTocRow(bookId,p,sec.start+idx)).join('')+'</nav>').join('')
  :'<nav aria-label="全书目录" class="booklist">'+vol.parts.map((p,i)=>bookTocRow(bookId,p,i)).join('')+'</nav>'
 return '<div class="flyleaf"><div><h1>'+vol.title+'</h1><div class="deckTitle">'+vol.sub+'</div>'+
 '<div class="bookStart"><a href="'+bookLink(bookId,0)+'">'+startLabel+'</a>'+savedPlace(bookId,'bookLast')+savedPlace(bookId,'bookPin')+'</div></div>'+
 orbitSeal()+'</div>'+preface+
 '<h2 class="tocHeading">目录</h2>'+toc+
 '<footer class="bar"><span>'+vol.version+'</span><a href="/">返回驾驶室</a></footer>'
}
function bookPage(bookId){
 const vol=allVolumes[bookId]
 const {part:i}=bookRoute(),p=vol.parts[i],tocHref=libraryPages.href(bookId)
 const tools=cabinSwitch+act('font','切换字号','','action','字<span class="optional">号</span>')+act('tone','切换阅读底色','theme')+
 (p?act('bookmark','保存书签','mark'):'')+act('copy','复制作品链接','link')+library
 const nav='<header><a href="/#desk" class="action" aria-label="工作台">'+icon('home')+'<span>工作台</span></a>'+
 (p?'<a class="bookReturn" href="'+tocHref+'">目录</a>':'')+'<div class="tools">'+tools+'</div></header>'
 let body
 if(!p)body=bookIndex(bookId)
 else{
   const notes=bookId==='cognition'&&i===8
   const last=vol.parts.length-1
   const foot=i===last?'<a href="'+tocHref+'">回到目录</a>':'<a href="'+bookLink(bookId,i+1)+'">'+(bookId==='cognition'&&i===7?'附录':'下一篇')+'　→</a>'
   const lead=notes?'<nav class="noteList" aria-label="各篇注脚">'+vol.parts.slice(0,8).map((v,n)=>'<a href="'+bookLink(bookId,8,'ref'+n)+'">'+v.tag+'</a>').join('')+'</nav>':''
   const lines=p.lines.map((html,n)=>notes&&html.startsWith('<h2')?html.replace('</h2>','<a href="'+bookLink(bookId,+html.match(/ref(\d)/)[1])+'">读原篇</a></h2>'):(html.startsWith('<p')&&/\bid="/.test(html)?html:html.replace(/^<p(?=[ >])/,'<p id="p'+n+'"'))).join('')
   const legacyResume=bookId==='after'&&i===0&&Number(saved('markafter'))>0?act('resume','回到书签','','tiny','回到书签'):''
   body='<div class="bar"><a class="sub" href="'+tocHref+'">'+vol.title+'　/　'+p.tag+'</a>'+(bookId==='cognition'&&!notes?'<a class="noteJump" href="'+bookLink(bookId,8,'ref'+i)+'">本篇注脚 ↗</a>':'')+legacyResume+'</div>'+
    '<h1>'+(p.title||p.tag)+'</h1>'+lead+lines+'<footer class="bar"><a href="'+(i?bookLink(bookId,i-1):tocHref)+'">←　'+(i?'上一篇':'目录')+'</a>'+foot+'</footer>'
 }
 return '<div class="view read volume '+(saved('tone')==='paper'?'paper':'')+'" style="--size:'+(Number(saved('font'))||20)+'px">'+nav+'<article class="'+(i===-1?'front':(bookId==='cognition'&&i===8)?'notes':'textPart')+'">'+body+'</article></div>'
}
function rememberBook(manual=false){
 const article=$('.volume article[data-part]')
 if(!article)return
 const bookId=article.dataset.book||'cognition'
 const vol=allVolumes[bookId]
 const i=Number(article.dataset.part)
 if(!manual&&bookId==='cognition'&&i===8)return
 const paragraphs=article.querySelectorAll('p[id]')
 const at=Array.from(paragraphs).find(el=>el.getBoundingClientRect().bottom>95)||paragraphs[paragraphs.length-1]
 if(!at)return
 const place=i+'/'+at.id
 saved(bookKey(bookId,manual?'bookPin':'bookLast'),place)
 if(manual&&bookId==='after'&&i===0&&/^p\d+$/.test(at.id))saved('markafter',String(Number(at.id.slice(1))+1))
 if(manual)toast(saved(bookKey(bookId,'bookPin'))===place?'已保存书签 · '+vol.parts[i].tag:'此浏览器无法保存书签')
}
function positionBook(){
 const {bookId,part,target}=bookRoute()
 if(part<0)return
 const article=$('.volume article')
 article.dataset.book=bookId
 article.dataset.part=part
 const node=target&&document.getElementById(target)
 if(node)node.scrollIntoView({block:'start'})
}
let bookTimer
window.addEventListener('scroll',()=>{
 if(!$('.volume article[data-part]'))return
 clearTimeout(bookTimer)
 bookTimer=setTimeout(()=>rememberBook(),220)
},{passive:true})
window.addEventListener('pagehide',()=>rememberBook())
function readPage(k){
 const [t,type,more,sub]=works[k],size=Number(saved('font'))||20
 const tools=cabinSwitch+act('font','切换字号','','action','字<span class="optional">号</span>')+act('tone','切换阅读底色','theme')+act('mark','保存书签','mark')
 return '<div class="view read '+(saved('tone')==='night'?'':'paper')+'" style="--size:'+size+'px">'+top(tools)+'<article><div class="bar"><span class="sub">'+more+'　/　'+sub+'</span>'+(Number(saved('mark'+k))>0?act('resume','回到书签','','tiny','回到书签'):'')+'</div><h1>'+t+'</h1>'+
 (k==='odyssey'&&typeof rcEssays!=='undefined'?rcEssays.odyssey.body:manuscripts[k]).split(/\r?\n/).filter(p=>p.trim()).map(p=>'<p>'+p.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')+'</p>').join('')+
 '<footer class="bar"><span>'+(k==='odyssey'?'全文完':'第一章完')+'</span>'+(k==='bell'?'<a href="/world-echo">阅读《世界残响事务所》　→</a>':'')+'<a class="action" href="/#desk">回到工作台</a></footer></article></div>'
}
function player(){return '<div class="view listen">'+top('')+'<div class="player"><img src="/cover.webp" alt="夜班车，车窗外的路灯"><div class="panel"><div class="meta">单曲　/　夜班车</div><h1>我以为我还来得及</h1><div class="timeline"><div class="wave">'+shape.map(v=>'<i style="height:'+Math.min(98,Math.max(4,(v-24)*1.6))+'%"></i>').join('')+'</div><input aria-label="歌曲进度" type="range" min="0" max="216" step=".1" value="0"></div><div class="time bar"><span id="time">00:00</span>03:36</div><div class="row transport">'+act('back','后退十秒','back','circle')+act('toggle','播放','play','big circle playButton')+act('next','前进十秒','next','circle')+'</div></div></div>'+cabinTracks()+'</div>'}
function cabinTracks(){return '<section class="cabinTracks" aria-label="舱内音乐"><h2>舱内音乐</h2><div class="tunes">'+tracks.map(({title:name,seconds},i)=>'<button class="track" data-tune="'+i+'"><span class="circle"></span><span>'+name+'<small>纯音乐　/　'+time(seconds)+'</small></span></button>').join('')+'</div></section>'}
function movie(k='film'){const f=films[k],t=works[k][0];return '<div class="view movie">'+top('')+'<video src="'+f.src+'" poster="'+f.poster+'" controls playsinline preload="metadata" aria-label="'+t+'"></video><h1>'+t+'</h1><div class="sub">'+works[k][3]+'</div><nav class="filmList" aria-label="放映室短片">'+Object.keys(films).map(id=>'<a href="'+libraryPages.href(id)+'"'+(id===k?' aria-current="page"':'')+'>'+works[id][0]+'<small>'+works[id][3]+'</small></a>').join('')+'</nav></div>'}
const time=x=>[Math.floor(x/60),Math.floor(x%60)].map(v=>('0'+v).slice(-2)).join(':')
function syncTime(){
 if($('#time')){
  $('#time').textContent=time(song.currentTime)
  $('.timeline input').value=song.currentTime
  document.querySelectorAll('.wave i').forEach((el,i)=>el.classList.toggle('on',i<song.currentTime/216*shape.length))
 }
 if($('#minitime'))$('#minitime').textContent=time(song.currentTime)
}
function audioUI(){
 let play=song.paused,txt=play?(song.ended?'重新播放':song.currentTime?'继续播放':'播放歌曲'):'暂停播放'
 mini.hidden=!cachedTime||current==='music'||isFilm(current)||song.ended||(current==='desk'&&chosen==='music')
 mini.innerHTML=mini.hidden?'':act('toggle',txt,play?'play':'pause','circle')+'<a href="/night-bus">夜班车　<span id="minitime"></span></a>'+act('stop','关闭播放器','close','tiny')
 document.querySelectorAll('.playButton').forEach(b=>{b.innerHTML=icon(play?'play':'pause')+(b.classList.contains('open')?txt:'');b.title=txt;b.setAttribute('aria-label',txt)})
 syncTime()
}
song.ontimeupdate=syncTime;song.onplay=()=>{waiting=false;cabin.pause();cachedTime=1;audioUI()};song.onpause=song.onended=audioUI
song.onerror=()=>toast('音频未能载入，请重新打开单曲')
if('scrollRestoration' in history)history.scrollRestoration='manual'
let lastVideo=0,lastVideoKey=''
cabin.addEventListener('play',()=>{song.pause()})
function render(){
 clearTimeout(bookTimer)
 rememberBook()
 const {id}=libraryPages.current()
 let k=id
 libraryPages.update()
 lastURL=location.href
 if(k.includes('/')){const b=k.split('/')[0];if(isBookId(b))k=b}
 if(!Object.hasOwn(works,k)&&k!=='desk'&&k!=='observatory')k='bridge'
 if(stopCruise){stopCruise();stopCruise=null;onboard.unmount()}
 if(drawer.open)drawer.close()
 if($('video')){lastVideo=$('video').ended?0:$('video').currentTime;lastVideoKey=current;$('video').pause()}
 if(isFilm(k))song.pause()
 if(isFilm(k)||k==='music'){waiting=false;cabin.pause()}
 if(featured.includes(k))chosen=k
 const pending=window.journey?.page(k,k==='cognition'?bookRoute().part:-1)
 if(k==='observatory'){
  current=k;document.title='航行观测室 · 地球方向'
  scrollTo(0,0);audioUI()
  mountObservatory(stage,pending)
  return
 }
 current=k
 stage.innerHTML=k==='bridge'?bridge():k==='desk'?desk():k==='music'?player():isFilm(k)?movie(k):isBookId(k)?bookPage(k):readPage(k)
 if(k==='bridge'){showDrawer('catalog',false);frameCabin();refreshHelm();syncDeck(flightMode);onboard.mount();stopCruise=cruise($('.outside'),$('.instruments canvas'),flightMode,onboard.sample);autoMusic()}
 if(isFilm(k)){let v=$('video');v.onplay=()=>{song.pause();cabin.pause()};if(lastVideo&&lastVideoKey===k)v.currentTime=lastVideo;v.onerror=()=>toast("影片未能载入，请重新打开短片")}
 if(k==='music'){$('.timeline input').oninput=e=>{song.currentTime=+e.target.value;syncTime()};updateTracks()}
 scrollTo(0,0);audioUI();syncCabin();if(isBookId(k))positionBook();onboard.continueReading(k)
}
let responseTimer,hoverKey
function displayCue(text,duration=1400){
 const hint=$('.confirm')
 if(!hint)return
 hoverKey=null
 clearTimeout(responseTimer)
 hint.textContent=text
 responseTimer=setTimeout(()=>{hint.textContent=''},duration)
}
function perform(id){
 if(current!=='bridge')return
 if(id==='status'){showDrawer('window');return}
 if(id==='illumination'){
   drawer.innerHTML=lightPanel()
   drawer.showModal()
   refreshHelm()
   return
 }
 if(id==='panel'){
   drawer.innerHTML=panelHTML()
   drawer.showModal()
   refreshHelm();syncDeck(flightMode)
   return
 }
 const [mode,info]=updateHelm(id,flightMode)
 flightMode=mode;stopCruise?.setMode(mode)
 if(drawer.open&&$('.readout'))$('.readout').textContent=info
 else displayCue(info)
}
document.addEventListener('click',e=>{
 const button=e.target.closest('[data-command]')
 if(!button)return
 button.classList.add('struck');setTimeout(()=>button.classList.remove('struck'),260)
 perform(button.dataset.command)
})
for(const type of ['pointerover','focusin'])document.addEventListener(type,e=>{
 const key=e.target.closest('.relic,.hardware,.scope,.lightNode,.lightZoom,.instruments,.radioKey,.radio .ambience')
 if(!key||drawer.open||e.pointerType==='touch'||key===hoverKey)return
 displayCue(key.getAttribute('aria-label'),2000)
 hoverKey=key
})
for(const type of ['pointerout','focusout'])document.addEventListener(type,e=>{
 if(hoverKey&&hoverKey.contains(e.target)&&!hoverKey.contains(e.relatedTarget)){
   displayCue('',0)
 }
})
const bindings={KeyW:'fast',KeyS:'slow',KeyR:'scan',KeyH:'panel',KeyP:'freeze'}
document.addEventListener('keydown',e=>{
 if(e.target.matches('input,textarea,select')||current!=='bridge'||drawer.open||e.altKey||e.ctrlKey||e.metaKey||$('.compartments')?.open)return
 if(e.key==='Escape'&&$('.atHelm')&&$('#consolePanel').hidden){approach();return}
 const id=bindings[e.code]
 if(id){e.preventDefault();if(!e.repeat||!['scan','freeze'].includes(id))perform(id)}
})
bindHelm(perform,displayCue)
document.addEventListener('input',e=>{
 if(e.target.id==='engine')perform('throttle')
})

const actions={
 radio,approach,earth:()=>onboard.open('earth'),
 catalog:()=>showDrawer('catalog'),window:()=>showDrawer('window'),close:()=>drawer.close(),
 ambience:showMusic,
 toggle:()=>{waiting=false;cabin.pause();if(song.paused)song.play().catch(()=>toast("请再点一次播放"));else song.pause()},
 stop:()=>{song.pause();song.currentTime=0;cachedTime=0;audioUI()},
 back:()=>song.currentTime=Math.max(0,song.currentTime-10),next:()=>song.currentTime=Math.min(216,song.currentTime+10),
 copy:async()=>{if(location.protocol==='file:'){toast('离线试阅，请从目录打开作品');return}try{await navigator.clipboard.writeText(libraryPages.share());toast("已复制链接，访问权限不变")}catch{prompt('复制当前地址',libraryPages.share())}},
 tone:()=>{let paper=$('.read').classList.toggle('paper');saved('tone',paper?'paper':'night')},
 font:()=>{let size=+saved('font')||20;size=size===24?18:size+2;saved('font',size);let p=scrollY/(document.documentElement.scrollHeight-innerHeight);$('.read').style.setProperty('--size',size+'px');scrollTo(0,p*(document.documentElement.scrollHeight-innerHeight));toast('字号 '+size)},
 bookmark:()=>rememberBook(true),
 mark:()=>{let p=Array.from(document.querySelectorAll('article p')).findIndex(n=>n.getBoundingClientRect().bottom>80);saved('mark'+current,Math.max(0,p)+1);toast('已保存当前段落')},
 resume:()=>{let p=document.querySelectorAll('article p')[+saved('mark'+current)-1];if(p)scrollBy(0,p.getBoundingClientRect().top-92)}
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button'),a=e.target.closest('a')
 if(a&&drawer.open)drawer.close()
 if(e.target===drawer&&e.clientX<drawer.getBoundingClientRect().left)drawer.close()
 if(!b)return
 if(b.dataset.speed!==undefined){
   controls.trim=1;flightMode=+b.dataset.speed;syncDeck(flightMode)
   if(stopCruise)stopCruise.setMode(flightMode)
   drawer.close()
   return
 }
 if(b.dataset.tune!==undefined){playTune(+b.dataset.tune);return}
 if(b.dataset.pick){chosen=b.dataset.pick;render();if(!e.detail)$('[data-pick="'+chosen+'"]').focus();return}
 if(b.dataset.do)actions[b.dataset.do]()
})
window.addEventListener('keydown',e=>{
 if(current!=='desk'||drawer.open||e.altKey||e.ctrlKey||e.metaKey)return
 if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();chosen=featured[(featured.indexOf(chosen)+(e.key==='ArrowRight'?1:featured.length-1))%featured.length];render();$('[data-pick="'+chosen+'"]').focus();$('[data-pick="'+chosen+'"]').scrollIntoView({block:'nearest',inline:'nearest'})}
})
window.addEventListener('scroll',()=>{if($('.read'))$('.read').style.setProperty('--progress',scrollY*100/(document.documentElement.scrollHeight-innerHeight)+'%')},{passive:true})
// Keep the audio elements mounted across navigations. Native and modified
// clicks on work links still have usable standalone destinations.
let lastURL=''
function follow(){if(lastURL!==location.href)render()}
window.addEventListener('popstate',follow)
window.addEventListener('hashchange',follow)
document.addEventListener('click',e=>{
 const a=e.target.closest('a[href]')
 if(!a||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||a.target||a.hasAttribute('download'))return
 const url=new URL(a.href)
 if(url.origin!==location.origin||!libraryPages.byPath.has(url.pathname))return
 e.preventDefault()
 if(url.href!==location.href)history.pushState(null,'',url)
 follow()
})
render()
})();
