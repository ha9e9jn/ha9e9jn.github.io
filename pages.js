// Shared by the visitor's browser and the build-time HTML renderer.
const libraryPages=(()=>{
 const origin='https://ha9e9jn.github.io'
 const titles={
  letter:'旧邮路里回来的东西',bell:'门铃坏了三个月',after:'我们凭什么说一件事情已经结束'
 }
 const entries={}
 function add(id,path,name,type,description,picture='cabin-preview.jpg',extra={}){
  const url=origin+path,image=origin+'/'+picture
  const title=id==='bridge'?'地球方向｜从地球带来的文字、音乐和影像':name+'｜地球方向'
  const schema={'@context':'https://schema.org','@type':type,name,url,inLanguage:'zh-CN',description,image,...extra}
  entries[id]={id,path,name,title,url,image,description,schema}
 }
 add('bridge','/','地球方向','WebSite','从地球带来的文字、音乐和影像。翻开《AI认知战》，听一首《夜班车》，或去放映室看一部短片。')
 add('cognition','/ai-cognition',volume.title,'Book',volume.sub+'。序幕、七篇正文和附录，可分篇阅读。','book.webp',{bookEdition:'V1.2'})
 const parts=['prologue','1','2','3','4','5','6','7','notes']
 for(const [i,p] of volume.parts.entries()){
  const first=p.lines[0].replace(/<[^>]*>/g,'').slice(0,90)
  add('cognition/'+i,'/ai-cognition/'+parts[i],p.tag+'　'+p.title+'｜AI认知战','Chapter',
   '《AI认知战》'+p.tag+'。'+first,'book.webp',{position:i+1,isPartOf:{'@type':'Book',name:volume.title,url:entries.cognition.url}})
 }
 entries.cognition.schema.hasPart=volume.parts.map((p,i)=>({'@type':'Chapter',name:p.title,url:entries['cognition/'+i].url}))
 const bookSlugs={sixthFloor:'/sixth-floor',oldWorld1:'/old-world-unextinguished',mondayEight:'/monday-eight',worldEcho:'/world-echo',after:'/after-judgment'}
 if(typeof rcVolumes!=='undefined'){
  for(const [bookId,basePath] of Object.entries(bookSlugs)){
   const vol=rcVolumes[bookId]
   if(!vol)continue
   const tocPath=bookId==='after'?basePath+'/contents':basePath
   add(bookId,tocPath,vol.title,'Book',vol.sub+'。'+vol.version+'，可分篇阅读。','book.webp',{bookEdition:vol.version})
   for(const [i,p] of vol.parts.entries()){
    const label=p.title?(p.tag+'　'+p.title):p.tag
    const firstLine=(p.lines.find(l=>l.startsWith('<p')&&!l.includes('bkBreak'))||p.lines[0]||'').replace(/<[^>]*>/g,'').slice(0,90)
    const partPath=p.slug?(basePath+'/'+p.slug):basePath
    add(bookId+'/'+i,partPath,label+'｜'+vol.title,'Chapter',
     '《'+vol.title+'》'+label+'。'+firstLine,'book.webp',{position:i+1,isPartOf:{'@type':'Book',name:vol.title,url:entries[bookId].url}})
   }
   entries[bookId].schema.hasPart=vol.parts.map((p,i)=>({'@type':'Chapter',name:p.title||p.tag,url:entries[bookId+'/'+i].url}))
  }
 }
 add('music','/night-bus','我以为我还来得及（夜班车）','MusicRecording','《我以为我还来得及（夜班车）》单曲，时长 3 分 36 秒。','cover.webp',
  {duration:'PT3M36S',audio:{'@type':'AudioObject',contentUrl:origin+'/night.mp3',encodingFormat:'audio/mpeg'}})
 add('film','/upstairs','楼下的上来了','VideoObject','《楼下的上来了》，一部 38 秒的短片。','poster.jpg',
  {duration:'PT38S',contentUrl:origin+'/film.mp4',thumbnailUrl:origin+'/poster.jpg',uploadDate:'2026-12-24',encodingFormat:'video/mp4'})
 add('alsoRight','/also-right','它也说我没错','VideoObject','《它也说我没错》，一部 38 秒的短片。','poster_also_right.jpg',
  {duration:'PT38S',contentUrl:origin+'/also_right.mp4',thumbnailUrl:origin+'/poster_also_right.jpg',uploadDate:'2026-12-25',encodingFormat:'video/mp4'})
 add('iGotIt','/i-got-it','I Got It（我懂了）','VideoObject','《I Got It》（我懂了），一部 25 秒的短片。','poster_i_got_it.jpg',
  {duration:'PT25S',contentUrl:origin+'/i_got_it.mp4',thumbnailUrl:origin+'/poster_i_got_it.jpg',uploadDate:'2026-12-25',encodingFormat:'video/mp4'})
 for(const [k,slug,section] of [['letter','old-post','小说第一章'],['bell','doorbell','小说第一章']]){
  const start=manuscripts[k].split(/\r?\n/).filter(Boolean).slice(0,k==='bell'?3:2).join('')
  add(k,'/'+slug,titles[k],'CreativeWork',section+'。'+start,k==='letter'?'letter.webp':'cabin-preview.jpg')
 }
 if(typeof rcEssays!=='undefined'&&rcEssays.odyssey){
  const od=rcEssays.odyssey
  const start=od.body.split(/\r?\n/).filter(Boolean).slice(0,2).join('')
  add('odyssey','/odyssey-review',od.title,'CreativeWork','影评定稿。'+start,'cabin-preview.jpg')
 }
 const byPath=new Map(Object.values(entries).map(p=>[p.path,p]))
 const home=entries.bridge
 function parse(loc){
  const hash=loc.hash.slice(1)
  const legacy=hash.match(/^(cognition\/[0-8])(?:\/(p\d{1,3}|ref[0-7]))?$/)
  const cleanPath=loc.pathname.length>1?loc.pathname.replace(/\/+$/,''):loc.pathname
  const page=byPath.get(loc.pathname)||byPath.get(cleanPath)||home
  const id=legacy?legacy[1]:Object.hasOwn(entries,hash)||hash==='desk'||hash==='observatory'?hash:page.id
  const isBookPart=/^(?:cognition|sixthFloor|oldWorld1|mondayEight|worldEcho|after)\/\d+$/.test(id)
  const target=legacy?.[2]||(isBookPart&&/^(p\d{1,4}|ref[0-7])$/.test(hash)?hash:'')
  return {id,target}
 }
 function href(id,target=''){
  const item=entries[id]
  return item?item.path+(target?'#'+target:''):'/#'+id
 }
 function current(){return parse(location)}
 function share(){
  const {id,target}=current()
  return location.origin+href(id,target)
 }
 function update(){
  const {id,target}=current(),page=entries[id]||home
  const url=new URL(href(id,target),location.origin)
  url.search=location.search
  if(location.protocol!=='file:'&&url.href!==location.href)history.replaceState(history.state,'',url)
  document.title=id==='observatory'?'航行观测室 · 地球方向':id==='desk'?'工作台 · 地球方向':page.title
  document.querySelector('link[rel=canonical]').href=page.url
  const fields={'description':page.description,'og:title':page.title,'og:description':page.description,'og:url':page.url,'og:image':page.image,'og:image:alt':page.name,'og:type':kind(page),'twitter:title':page.title,'twitter:description':page.description,'twitter:image':page.image}
  for(const tag of document.head.querySelectorAll('meta')){
   const attr=tag.name||tag.getAttribute('property')
   if(Object.hasOwn(fields,attr))tag.content=fields[attr]
  }
  const data=document.getElementById('work-data')
  if(data)data.textContent=JSON.stringify(page.schema)
 }
 function kind(p){return ({Book:'book',Chapter:'article',VideoObject:'video.other',MusicRecording:'music.song',CreativeWork:'article'})[p.schema['@type']]||'website'}
 return {origin,entries,byPath,href,parse,current,share,update,kind}
})()
