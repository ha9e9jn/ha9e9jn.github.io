import {slots, defaults, works} from './config.js'
const hostSite='https://ha9e9jn.github.io'
const storageKey='earthward.between.v1'
const read=()=>{try{return JSON.parse(localStorage.getItem(storageKey))||{}}catch{return {}}}
export function mount(room,{legacy=null}={}){
 const host=document.createElement('div')
 host.setAttribute('data-between','')
 host.style.cssText='position:absolute;inset:0;pointer-events:none;z-index:2'
 host.style.visibility='hidden'
 const root=host.attachShadow({mode:'open'})
 root.innerHTML='<link rel="stylesheet" href="'+new URL('room.css',import.meta.url)+'"><div class="objects"></div><dialog aria-labelledby="scene-title"></dialog>'
 const layer=root.querySelector('.objects'),dialog=root.querySelector('dialog')
 let ready=false
 const oldDisplay=legacy?.style.display
 root.querySelector('link').onload=()=>{if(host.isConnected){ready=true;draw();host.style.visibility='visible'}}
 dialog.addEventListener('keydown',e=>e.stopPropagation())
 room.append(host)
 const recovered=read(),state=recovered&&typeof recovered==='object'&&!Array.isArray(recovered)?recovered:{}, choices={...defaults,...state.layout}
 const save=()=>{try{localStorage.setItem(storageKey,JSON.stringify(state))}catch{}}
 let timer,focusKey,audio
 function play(kind){
   if(!choices.sound)return
   try{
     audio??=new (window.AudioContext||window.webkitAudioContext)()
     if(audio.state==='suspended')audio.resume()
     const bell=kind==='bell',t=audio.currentTime
     for(const [freq,level,duration] of bell?[[842,.075,1.6],[1268,.026,1.1],[2198,.014,.37],[3420,.011,.17]]:[[166,.038,.07],[360,.02,.038]]){
       const o=audio.createOscillator(),g=audio.createGain()
       o.frequency.value=freq;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(level,t+.004);g.gain.exponentialRampToValueAtTime(.00001,t+duration)
       o.connect(g).connect(audio.destination);o.start(t);o.stop(t+duration+.01)
     }
   }catch{}
 }
 function draw(){
   layer.replaceChildren()
   const automatic=legacy&&!state.pinned
   const letter=automatic&&new URL(legacy.href).searchParams.has('letter')
   const showPost=!!slots.post&&Object.hasOwn(slots.post.items,choices.post)&&(!automatic||letter)
   if(legacy&&ready)legacy.style.display=showPost||(slots.post&&state.pinned&&choices.post==='off')?'none':oldDisplay
   for(const [id,slot] of Object.entries(slots)){
     if(id==="post"&&!showPost)continue
     const item=choices[id]
     if(!Object.hasOwn(slot.items,item))continue
     const {name,art}=slot.view(item,state)
     const b=document.createElement('button')
     b.type='button';b.className='object '+id;b.setAttribute('aria-label',name)
     b.innerHTML=art+'<span class="hint">'+name+'</span>'
     b.onclick=()=>{focusKey=id;clear();slot.open(item,ctx)}
     layer.append(b)
   }
 }
 function scene(label,html,actions={},kind=''){
   dialog.className=kind
   dialog.innerHTML='<section><header><h2 id="scene-title">'+label+'</h2><button class="close" data-do="close" aria-label="回驾驶室">×</button></header>'+html+'</section>'
   dialog.querySelectorAll('[data-do]').forEach(el=>el.onclick=()=>{
     let k=el.dataset.do
     if(k==='close')dialog.close()
     else actions[k]?.(el)
   })
   if(!dialog.open)dialog.showModal()
   dialog.scrollTop=0
   dialog.querySelector('h2').tabIndex=-1;dialog.querySelector('h2').focus({preventScroll:true})
 }
 const link=(id,label)=>'<a target="_blank" rel="noopener noreferrer" href="'+hostSite+works[id][1]+'">'+(label||works[id][0])+'</a>'
 function setSlot(id,item){
   if(!Object.hasOwn(slots,id))return
   choices[id]=item
   state.layout={...choices}
   save();draw()
 }
 const ctx={state,scene,link,save,play,draw,setSlot,close:()=>dialog.close()}
 dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
 dialog.onclose=()=>{if(focusKey)layer.querySelector('.'+focusKey)?.focus({preventScroll:true});focusKey=null}
 function arrange(){
   if(!ready)return
   let rows=''
   for(const [id,slot] of Object.entries(slots)){
     const rotate=id==='post'&&legacy
     const selected=rotate&&!state.pinned?'auto':choices[id]
     rows+='<fieldset><legend>'+slot.label+'</legend><div class="choices">'+Object.entries({...(rotate?{auto:'轮换'}:{}),...slot.items,off:'撤下'}).map(([key,label])=>'<label><input type="radio" name="'+id+'" value="'+key+'" '+(selected===key?'checked':'')+'><span>'+label+'</span></label>').join('')+'</div></fieldset>'
   }
   scene('舱内布置',rows+'<label class="sound"><input type="checkbox" id="sound" '+(choices.sound?'checked':'')+'> 机械音效</label><p class="note">只在这台设备上记住布置和故事进度。</p><footer><button data-do="reset">重置</button><button class="primary" data-do="close">回驾驶室</button></footer>',{reset(){
     for(const key of Object.keys(state))delete state[key]
     Object.assign(choices,defaults);save();draw();dialog.close()
   }},'layout')
   dialog.querySelectorAll('input').forEach(el=>el.onchange=()=>{
     if(el.type==='checkbox')choices.sound=el.checked
     else if(el.name==='post'){
       state.pinned=el.value!=='auto'
       choices.post=state.pinned?el.value:defaults.post
       state.mail='sealed'
     }else choices[el.name]=el.value
     state.layout={...choices};save();draw()
   })
 }
 function clear(){
   clearTimeout(timer);layer.classList.remove('finding');legacy?.classList.remove('ew-reveal')
 }
 function find(){
   if(!layer.children.length&&(!legacy||legacy.style.display==='none')){arrange();return}
   clear();layer.classList.add('finding')
   legacy?.classList.add('ew-reveal')
   timer=setTimeout(clear,5500)
 }
 function rotate(){
   clear()
   if(state.pinned){
     const repeat=choices.post==='letter'&&legacy&&new URL(legacy.href).searchParams.has('letter')
     state.pinned=false;choices.post=defaults.post;state.layout={...choices};save()
     // The legacy queue occupies the same physical slot. Skip a duplicate once.
     if(repeat)window.dispatchEvent(new Event('earthward:next'))
   }
   draw()
   if(legacy?.style.display==='none'&&document.activeElement===legacy)layer.querySelector('.post')?.focus({preventScroll:true})
 }
 return {find,arrange,rotate,destroy(){
   clear();dialog.close();audio?.close();host.remove()
   if(legacy)legacy.style.display=oldDisplay
 }}
}
