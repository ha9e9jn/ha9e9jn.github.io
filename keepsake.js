/* Place this script next to stamp.html and keepsake.html. Only the extra object is mounted. */
(()=>{
'use strict';
if(document.getElementById('ew-keepsake-style'))return;
const base=new URL('.',document.currentScript.src);
const style=document.createElement('style');style.id='ew-keepsake-style';
style.textContent=`
.passage .ew-find{position:absolute;z-index:2;display:block;left:39.85%;top:54.59%;width:6.45%;height:6.8%;margin:0;padding:0;border:0;background:none;transform:translate(-50%,-71%);isolation:isolate;cursor:pointer;outline-offset:4px;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.passage .ew-find:before{content:"";position:absolute;right:4%;top:58%;min-width:44px;min-height:44px;width:96%;height:90%;transform:translateY(-50%)}
.passage .ew-find svg{fill:black;stroke:none;stroke-width:1;stroke-linecap:butt;stroke-linejoin:miter;position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible;transition:filter .3s}
.ew-find .ew-tip{position:absolute;font:400 14px/1.6 'Songti SC','Noto Serif CJK SC',serif;letter-spacing:.1em;white-space:nowrap;top:113%;left:50%;transform:translateX(-50%);text-shadow:0 1px 6px #000,0 0 12px #000;color:#ffdda8;opacity:0;transition:opacity .26s;pointer-events:none}
.ew-find:focus-visible .ew-tip{opacity:1}
@media(hover:hover){.ew-find:hover .ew-tip{opacity:1}.passage .ew-find:hover svg{filter:brightness(1.3)}}
.passage .ew-find:active svg{filter:brightness(1.45)}
.bridge .passage .approach{z-index:3}.bridge.atHelm .ew-swap,.bridge.atHelm .ew-find{display:none}
@media(max-aspect-ratio:24/25){.passage .ew-find{top:55.45%;left:37.1%;width:9.7%;height:3.3%}.passage .ew-find:before{right:30%;min-width:46px;min-height:48px}}
@media(prefers-reduced-motion:reduce){.passage .ew-find *{transition:none!important}}
`;
document.head.append(style);
const key='earthward.cabin.objects.v1';
let saved;
try{saved=JSON.parse(localStorage.getItem(key))}catch{}
let queue=Array.isArray(saved?.queue)?saved.queue.filter(n=>[0,1,2].includes(n)):[],last=saved?.last;
function next(){
 if(!queue.length){
  queue=Math.random()<.5?[1,2]:[2,1];
  if(last===undefined)queue.unshift(0);
  else {queue.splice(Math.floor(Math.random()*3),0,0);if(queue[0]===last)queue.push(queue.shift())}
 }
 last=queue.shift();
 try{localStorage.setItem(key,JSON.stringify({queue,last}))}catch{}
 return last
}
const props=[
 ['一份待批的报告','stamp.html',`
 <path d="M1 41L77 29 116 42 51 59Z" fill="#080807" opacity=".82" filter="url(#soft)"/>
 <path d="M2 39L78 29 114 41 51 53 23 51Z" fill="#44352a"/>
 <path d="M4 38L79 29 113 40 52 52 21 49Z" fill="url(#sheet)"/>
 <path d="M10 37L77 28 109 38Q91 39 69 45L33 45Z" fill="url(#vellum)"/>
 <path d="M22 40L65 34M27 41L74 35M39 41L78 36M43 42L72 38" stroke="#383331" opacity=".7" stroke-width=".68"/>
 <path d="M32 45L69 45 51 54Q41 50 32 45" fill="url(#fold)"/>
 <path d="M32 45H69" stroke="#efd5a2" stroke-width=".72" opacity=".77"/>
 <ellipse cx="69" cy="37" rx="23" ry="5.3" fill="#281613" opacity=".75" filter="url(#soft)"/>
 <g transform="translate(7,0)">
 <path d="M42 33L65 29 77 32 77 39 53 42 42 39Z" fill="#160f0e"/>
 <path d="M43 31L65 28 77 31 77 37 53 40 43 37Z" fill="url(#wood)"/>
 <path d="M43 32L53 35 77 32 77 36 53 39 43 36Z" fill="#391811"/>
 <path d="M43 32L53 35 77 32" stroke="#c98547" stroke-width=".9" fill="none"/>
 <path d="M44 31L66 28 77 31 53 35Z" fill="#754022"/>
 <ellipse cx="60" cy="31" rx="10" ry="2.6" fill="#271710"/>
 <path d="M52 31 Q52 28 55 26 C61 17 48 15 49 8 C50 -2 69 -2 71 8 C72 16 59 18 65 26 Q69 28 68 31 Q60 34 52 31Z" fill="url(#wood)" stroke="#221410" stroke-width=".9"/>
 <ellipse cx="60" cy="8" rx="10.3" ry="7.5" fill="url(#knob)"/>
 <path d="M52 6Q56 1 62 3M54 28Q58 26 64 27" stroke="#f5be78" stroke-width="1.1" fill="none" opacity=".82"/>
 <path d="M54 27Q60 29 66 27L68 30Q59 32 52 30Z" fill="url(#rim)"/>
 <path d="M69 6q2 3-1 7" fill="none" stroke="#accfe0" opacity=".52"/>
 </g>`],
 ['一张考勤卡','keepsake.html?card',`
 <ellipse cx="56" cy="45" rx="53" ry="5" opacity=".92" fill="#07090b" filter="url(#soft)"/>
 <path d="M8 41L68 24 110 36 87 46 37 49Z" fill="#30261b"/>
 <path d="M8 39L68 23 109 35 84 45 36 45Z" fill="url(#card)"/>
 <path d="M36 45H84L60 54Q50 50 36 45" fill="url(#edge)"/>
 <path d="M36 45H84" stroke="#cadad0" opacity=".83" stroke-width=".85"/>
 <path d="M17 39L75 25 81 27 27 42Z" fill="#233139"/>
 <g fill="#182327"><ellipse cx="43" cy="41" rx="3.2" ry="1.1"/><ellipse cx="54" cy="38" rx="3.2" ry="1.1"/><ellipse cx="65" cy="35" rx="3.2" ry="1.1"/><ellipse cx="76" cy="32" rx="3.2" ry="1.1"/></g>
 <path d="M58 43L88 32 103 36 79 44Z" fill="#78502f"/>
 <path d="M58 42L88 31 106 32 79 42Z" fill="url(#vellum)"/>
 <path d="M78 40l13-6" stroke="#833523" stroke-width="2"/>
 <path d="M31 39C15 46 30 51 43 43L58 35C66 31 61 28 53 31L32 40Q24 44 33 45" stroke="#241912" stroke-width="3.5" fill="none"/>
 <path d="M31 38C15 45 30 50 43 42L58 34C66 30 61 27 53 30L32 39Q24 43 33 44" stroke="url(#rim)" stroke-width="2" fill="none"/>`],
 ['一封没拆的信','keepsake.html?letter',`
 <path d="M2 40L74 25 116 40 51 60Z" opacity=".9" fill="#060608" filter="url(#soft)"/>
 <path d="M1 37L76 24 116 39 84 46 40 49Z" fill="#5e422f"/>
 <path d="M1 36L76 23 116 38 80 45 35 45Z" fill="url(#vellum)"/>
 <path d="M35 45H80L54 57Q44 51 35 45" fill="url(#fold)"/>
 <path d="M1 36L65 40 76 23" fill="#372317"/>
 <path d="M1 36L63 38 76 23Z" fill="url(#flap)"/>
 <path d="M35 45H80" stroke="#f1cf96" stroke-width=".8"/>
 <path d="M82 33L115 38 83 40" stroke="#674732" stroke-width=".8" fill="none"/>
 <ellipse cx="61" cy="38" rx="15" ry="5.5" fill="#301510" opacity=".85"/>
 <path d="M49 36Q49 31 57 30T72 31Q78 32 75 36Q74 41 62 41Q48 42 49 36Z" fill="url(#wax)"/>
 <ellipse cx="62" cy="34" rx="10" ry="3.8" fill="none" stroke="#ce6940" stroke-width="1.1"/>
 <path d="M50 33L56 31M59 33l7 2" stroke="#ffaf69" stroke-width="1.4"/>`]
];
function icon(body){return `<svg viewBox="0 0 120 64" preserveAspectRatio="none" aria-hidden="true"><defs>
<filter id="soft" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="1.5"/></filter>
<linearGradient id="sheet"><stop stop-color="#4a3426"/><stop offset=".48" stop-color="#8b7656"/><stop offset="1" stop-color="#544f43"/></linearGradient>
<linearGradient id="vellum" x2=".24" y2="1"><stop stop-color="#6c716e"/><stop offset=".5" stop-color="#b59a70"/><stop offset="1" stop-color="#ded0aa"/></linearGradient>
<linearGradient id="flap" x2=".1" y2="1"><stop stop-color="#7f7158"/><stop offset="1" stop-color="#d7b78a"/></linearGradient>
<linearGradient id="fold" x2="0" y2="1"><stop stop-color="#b5946a"/><stop offset=".3" stop-color="#755439"/><stop offset="1" stop-color="#41312a"/></linearGradient>
<linearGradient id="card" x2="0" y2="1"><stop stop-color="#3d545e"/><stop offset="1" stop-color="#aab8ad"/></linearGradient>
<linearGradient id="edge" x2="0" y2="1"><stop stop-color="#697c7b"/><stop offset="1" stop-color="#2d3532"/></linearGradient>
<linearGradient id="wood"><stop stop-color="#471607"/><stop offset=".32" stop-color="#9f5528"/><stop offset=".54" stop-color="#52200c"/><stop offset=".83" stop-color="#150d0a"/><stop offset="1" stop-color="#675948"/></linearGradient>
<radialGradient id="knob" cx=".32" cy=".22" r=".8"><stop stop-color="#ecaf66"/><stop offset=".26" stop-color="#994224"/><stop offset=".76" stop-color="#37140b"/><stop offset="1" stop-color="#190e0b"/></radialGradient>
<radialGradient id="wax" cx=".35" cy=".28"><stop stop-color="#cc5133"/><stop offset="1" stop-color="#5b180f"/></radialGradient>
<linearGradient id="rim"><stop stop-color="#764320"/><stop offset=".32" stop-color="#ffcd81"/><stop offset=".68" stop-color="#7b471f"/><stop offset="1" stop-color="#a5aaa3"/></linearGradient>
</defs>${body}</svg>`}
function mount(force=false){
 const room=document.querySelector('.bridge .passage');if(!room)return;
 const nav=room.closest('.bridge').querySelector('.compartments nav')
 if(nav&&!nav.querySelector('.ew-swap')){
   const swap=document.createElement('button')
   swap.type='button';swap.className='ew-swap';swap.textContent='换一件'
   swap.addEventListener('click',()=>{mount(true);nav.closest('details').open=false;room.querySelector('.ew-find')?.focus({preventScroll:true})})
   nav.append(swap)
 }
 let item=room.querySelector('.ew-find');if(item&&!force)return;
 if(!item){item=document.createElement('a');item.className='ew-find';room.append(item)}
 const [label,path,body]=props[next()];item.setAttribute('aria-label',label);item.href=new URL(path,base);
 item.innerHTML=icon(body)+'<span class="ew-tip">'+label+'</span>';
}
mount();window.addEventListener('earthward:next',()=>mount(true));
window.addEventListener('pageshow',e=>{if(e.persisted)mount(true)});
const stage=document.querySelector('#stage');if(stage)new MutationObserver(()=>mount()).observe(stage,{childList:true})
})();
