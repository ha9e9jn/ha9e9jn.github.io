// The origin is the lower right edge of the enamel cup, in each background's own projection.
// Clipping out the cup foot lets the original painting supply the occlusion.
function slip(isTicket, opened){
 const shape=isTicket?'M9 14 L72 6 94 12.2 32 20 Z':'M3 13.5 L66 5.7 97 12 34 21.7 Z'
 const ink=isTicket?
 '<path d="M59 8l21 5 M63 7l20 5 M43 13l13-2 M47 15l14-2 M51 16l12-2" stroke="#313438" stroke-width=".85" opacity=".86"/><ellipse cx="74" cy="10" rx="4.6" ry="1.6" fill="#773d2e"/>':
 '<path d="M8 13.4L62 14 66 6 58 12.7 24 12.2" fill="#382920"/><path d="M7 13L61 13.2 66 5.9" fill="#877052"/><path d="M35 21L59 13 90 13.1" fill="none" stroke="#45352a" stroke-width=".7"/>'+
 (opened?'<g stroke="#4e3123" fill="none" stroke-width=".95"><ellipse cx="69" cy="12" rx="8" ry="2.6"/><path d="M49 16l31-5M50 14.5l29-5"/></g>':
 '<ellipse cx="63" cy="14" rx="7" ry="2.7" fill="#332118"/><ellipse cx="63" cy="12.5" rx="6.4" ry="2.5" fill="url(#wax)"/><path d="M58 12Q60 10 65 11" stroke="#bc7950" fill="none" stroke-width=".8"/>')
 return `<svg viewBox="0 0 100 26" preserveAspectRatio="none" aria-hidden="true">
 <defs>
 <clipPath id="beside"><path d="M50 0H100V26H0V14.7Q22 15 40 13.8Q49 13.2 50 10Z"/></clipPath>
 <linearGradient id="stock" x1="0" x2=".24" y2="1"><stop stop-color="#353639"/><stop offset=".46" stop-color="${isTicket?'#616765':'#786247'}"/><stop offset=".9" stop-color="${isTicket?'#8e8980':'#af9065'}"/><stop offset="1" stop-color="#75604e"/></linearGradient>
 <linearGradient id="shade"><stop offset=".08" stop-color="#100c09" stop-opacity=".96"/><stop offset=".42" stop-color="#1b110c" stop-opacity=".73"/><stop offset=".69" stop-color="#231c15" stop-opacity=".04"/><stop offset="1" stop-color="#405462" stop-opacity=".39"/></linearGradient>
 <radialGradient id="wax" cx=".36" cy=".12" r=".75"><stop stop-color="#9b4d2c"/><stop offset=".61" stop-color="#65261a"/><stop offset="1" stop-color="#39160f"/></radialGradient>
 <filter id="contact" x="-10%" y="-50%" width="120%" height="200%"><feGaussianBlur stdDeviation="1.1"/></filter>
 </defs>
 <g clip-path="url(#beside)">
 <path d="${shape}" transform="translate(0 1.5)" filter="url(#contact)" fill="#070605" opacity=".85"/>
 <path d="${shape}" transform="translate(0 .8)" fill="#443424"/>
 <path d="${shape}" fill="url(#stock)"/>
 ${ink}
 <path d="${shape}" fill="url(#shade)"/>
 </g></svg>`
}
const envelope=opened=>slip(false,opened)
const ticket=slip(true,false)
function ride({scene,link,state,close,setSlot}){
 state.mail='ticket';setSlot('post','ticket')
 scene('从信里掉出的车票',`<div class="ticket"><span>夜 班 车</span><i>单程</i><strong>我以为我还来得及</strong><div class="perforation"></div><div class="code"></div><small>地球方向　 /　 03:36</small></div>
 <footer><button data-do="return">收好车票</button>${link('night','去听这首歌')}</footer>`,{return(){state.mail='sealed';setSlot('post','letter');close()}})
}
function route(ctx){
 const {scene,link}=ctx
 scene('旧邮路 · 退件与封存室',`<div class="letter"><small>旧邮路里回来的东西</small><p>“你以前更在意人还在不在。”老何说，“至于她愿不愿意，你总觉得等你把东西送到以后再说也<button class="ink" data-do="ticket">来得及</button>。”</p><span class="postmark">旧邮路</span></div>
 <footer>${link('old','读这封未寄之信')}<button data-do="ticket">翻到背面</button></footer>`,{ticket:()=>ride(ctx)})
}
function reply(ctx){
 const {scene,state,link,setSlot}=ctx
 state.mail='opened';setSlot('post','letter')
 scene('一封回信',`<div class="letter"><small>回　信</small><p>你的信，我读了。<br>道歉我也收到了。</p><button class="postmark" aria-label="查看旧邮戳" data-do="post">旧邮路</button></div>
 <p class="caption">信到这里就结束了。</p><footer>${link('judgment','读一段《判断之后》')}<button data-do="post">看看邮戳</button></footer>`,{post:()=>route(ctx)})
}
function seal(ctx){
 const {scene,link}=ctx
 scene('七日和解请求',`<div class="letter"><small>世界残响事务所　/　来件</small><p>请在七日内，<br>与本人完成和解。</p><span class="postmark">七日内</span></div><footer>${link('seven','老人把信放在桌上')}<button data-do="reply">再看那封回信</button></footer>`,{reply:()=>reply(ctx)})
}
export const post={
 label:'搪瓷杯旁',items:{letter:'回信',seven:'和解信',ticket:'车票'},
 view(item,s){
   if(item==='ticket'||(item==='letter'&&s.mail==='ticket'))return {name:'一张夜班车票',art:ticket}
   const opened=item==='letter'&&s.mail==='opened'
   return {name:item==='seven'?'七日和解请求':opened?'盖了邮戳的回信':'一封没拆的信',art:envelope(opened)}
 },
 open(item,ctx){
   if(item==='seven')return seal(ctx)
   if(item==='ticket'||ctx.state.mail==='ticket')return ride(ctx)
   if(ctx.state.mail==='opened')return reply(ctx)
   ctx.scene('一封没拆的信',`<button aria-label="拆开蜡封" class="envelope" data-do="unseal"><span class="seal">封</span></button><p class="caption">你寄出一封道歉信。今天，回信到了。</p><footer><button data-do="close">先放下</button><button data-do="unseal" class="primary">拆开蜡封</button></footer>`,{unseal:()=>reply(ctx)})
 }
}
