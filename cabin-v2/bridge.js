import {mount} from './index.js'
const stage=document.querySelector('#stage')
let active,room,prop,href,buttons=[]
function drop(){
 active?.destroy()
 buttons.forEach(b=>b.remove())
 buttons=[]
 room=active=prop=null
}
function sync(){
 const next=stage.querySelector('.bridge:not(.atHelm) .passage')
 if(!next){if(active)drop();return}
 const item=next.querySelector('.ew-find')
 if(active&&next===room&&prop===item){
   if(href!==item?.href){href=item?.href;active.rotate()}
   return
 }
 drop()
 room=next;prop=item;href=item?.href
 active=mount(room,{legacy:item})
 const nav=room.closest('.bridge').querySelector('.compartments nav')
 if(!nav)return
 for(const [name,action] of [['找一找','find'],['舱内布置','arrange']]){
   const button=document.createElement('button')
   button.type='button';button.textContent=name
   if(action==='arrange')button.setAttribute('aria-haspopup','dialog')
   button.onclick=()=>{
     const details=nav.closest('details')
     if(details){details.open=false;details.querySelector('summary')?.focus({preventScroll:true})}
     active?.[action]()
   }
   nav.append(button);buttons.push(button)
 }
}
const observer=new MutationObserver(sync)
if(stage&&typeof HTMLDialogElement!=='undefined'&&HTMLDialogElement.prototype.showModal){
 sync()
 observer.observe(stage,{childList:true,subtree:true,attributes:true,attributeFilter:['href','class']})
}
export function uninstall(){observer.disconnect();drop()}
