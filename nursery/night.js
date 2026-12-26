import {show,item,rest,replay,touchPlant,paintPortrait} from './plant.js?v=worktop6'
const $=id=>document.getElementById(id)
const originals=[
 ['一颗纽扣','《六楼，到了》第四节','那天一家人趴在地上捡了十分钟。弟弟说少了一颗。会是这颗吗？','/sixth-floor/4/#p12','六盏灯','碰一碰花，看看第六盏灯。','六……楼，到了。'],
 ['旧钥匙和半截门牌','《旧邮路里回来的东西》','旧邮站收回了一把挂着半截门牌的旧钥匙。','/old-post/','寄信花','碰一碰花瓣，风里有一封信。','地址只写了两个字，地球。'],
 ['老杜的螺丝刀','《世界残响事务所》第一章','老杜看着手里的螺丝刀。“所以？”','/world-echo/1/#p6','响铃草','轻碰花心，试试门铃修好了没。','门铃没修好，花倒是会响了。'],
 ['听风','','','','逐风花','碰一碰它，送几粒种子去远方。','下一颗种子，也许会落在你家。']
]
const blank=()=>({seed:Math.floor(Math.random()*2147483646)+1,steps:[]})
let cache={}
try{cache=JSON.parse(localStorage.getItem('earthward.nursery.v1'))||{}}catch{}
let pots=Array.isArray(cache.pots)?cache.pots.filter(p=>p&&Number.isInteger(p.seed)&&Array.isArray(p.steps)&&p.steps.length<=3&&p.steps.every((n,i)=>Number.isInteger(n)&&n>=0&&n<(i===2?4:2))):[]
if(!pots.length)pots=[blank()]
let at=Number.isInteger(cache.at)&&pots[cache.at]?cache.at:0,muted=!!cache.muted,won=!!cache.won
let audio,quiet=false
function save(){try{localStorage.setItem('earthward.nursery.v1',JSON.stringify({pots,at,muted,won}))}catch{quiet=true}}
function sound(bell=false){
 if(muted)return
 try{
 audio??=new(window.AudioContext||window.webkitAudioContext)()
 if(audio.state==='suspended')audio.resume()
 for(let i=0;i<3;i++){
 const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime
 o.frequency.value=(bell?[888,1592,2317]:[103,292,417])[i]
 g.gain.setValueAtTime(.035/(i+1),t);g.gain.exponentialRampToValueAtTime(.0001,t+(bell?.84:.085))
 o.connect(g).connect(audio.destination);o.start();o.stop(t+1)
 }
 }catch{}
}
const gallery=$('gallery')
function viewFlower(i){
 const name=originals[i][4]
 paintPortrait(i);$('art').setAttribute('aria-label',name);$('artName').textContent=name
 $('portrait').classList.remove('enlarged');$('portrait').setAttribute('aria-label','放大原画')
 Array.from($('flowers').children).forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
}
originals.forEach((v,i)=>add(v[4],()=>viewFlower(i),$('flowers')))
function inspect(i){
 viewFlower(i)
 if(!gallery.open)gallery.showModal()
}
$('detail').onclick=()=>inspect(pots[at].steps[2]??0)
$('back').onclick=()=>gallery.close()
$('portrait').onclick=event=>{
 const el=$('portrait')
 const r=$('art').getBoundingClientRect()
 $('art').style.transformOrigin=event.detail?((event.clientX-r.x)/r.width*100)+'% '+((event.clientY-r.y)/r.height*100)+'%':'50% 34%'
 const close=el.classList.toggle('enlarged')
 el.setAttribute('aria-label',close?'缩小原画':'放大原画')
}
gallery.onclose=()=>{if(location.hash==='#gallery')history.replaceState(null,'',location.pathname+location.search)}
const dialog=document.querySelector('dialog')
$('close').onclick=()=>dialog.close()
dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
function modal(title){
 $('subject').textContent=title;$('inside').replaceChildren()
 if(!dialog.open)dialog.showModal()
}
function add(txt,fn,where=$('inside'),small=''){
 const el=document.createElement('button');el.textContent=txt;el.onclick=fn
 if(small){const sub=document.createElement('small');sub.textContent=small;el.append(sub)}
 where.append(el);return el
}
function say(t){const el=document.createElement('p');el.textContent=t;$('inside').append(el)}
function action(t,fn){return add(t,fn,$('choices'))}
function use(n){
 const p=pots[at]
 delete p.waiting
 p.steps[2]=n;save();render(true)
}
const traces=['弟弟说少了一颗。会是这颗吗？','旧邮站收回了一把旧钥匙。','老杜看着手里的螺丝刀。“所以？”']
function story(i,text=traces[i]){
 const [,book,,path]=originals[i]
 const link=document.createElement('a')
 link.href=path
 link.target='_blank';link.rel='noopener noreferrer'
 link.textContent=text;link.setAttribute('aria-label',text+' 读'+book)
 $('line').replaceChildren(link)
}
const objects=originals.slice(0,3).map(([name],i)=>{
 const b=add('',()=>pick(i),$('table'))
 b.innerHTML=item(i);b.setAttribute('aria-label',name)
 return b
})
function mark(i){
 objects.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)))
}
function pick(i){
 const p=pots[at]
 if(p.steps.length<2){
   p.waiting=i;save();mark(i)
 }else use(i)
 story(i)
 touchPlant()
 if(i===2)sound(true)
}
function nameOf(p){
 return p.name||(!complete(p)?['无名的幼苗','刚抽枝的幼苗','含苞的幼苗'][p.steps.length]:(p.steps[0]?'日暮':'月白')+' · '+originals[p.steps[2]][4])
}
function complete(p){return p.steps.length===3}
$('shelf').onclick=()=>{
 modal('我的花架')
 say(quiet?'本次只能临时保存。':'只存在这台设备的当前浏览器里。离开多久，花都在。')
 const list=document.createElement('div');list.className='rows';$('inside').append(list)
 pots.forEach((p,i)=>{
 const b=add(nameOf(p),()=>{at=i;save();dialog.close();render()},list,i===at?'窗边':complete(p)?'已开花':'生长中')
 if(i===at)b.className='current'
 })
 add('给窗边这株取名',rename)
 add('再种一株',()=>{pots.push(blank());at=pots.length-1;save();dialog.close();render()})
}
function rename(){
 modal('给它一个名字')
 const f=document.createElement('input');f.placeholder=nameOf(pots[at]);f.maxLength=10;f.value=pots[at].name||'';f.setAttribute('aria-label','植物的名字');$('inside').append(f)
 const ok=()=>{pots[at].name=f.value.trim().slice(0,10);save();dialog.close();render()}
 f.onkeydown=e=>{if(!e.isComposing&&e.key==='Enter')ok()}
 add('写在花牌上',ok);f.focus()
}
function render(animate=false){
 const p=pots[at],level=p.steps.length
 show(p,animate);$('title').textContent=nameOf(p)
 $('choices').replaceChildren()
 $('line').textContent=['它探出了头。想让它朝哪边长？','叶子舒展开了。给它一点水吧。','花苞在等一个故事。',originals[p.steps[2]]?.[5]][level]
 const waiting=[0,1,2].includes(p.waiting)?p.waiting:undefined
 mark(p.steps[2]??waiting)
 const grow=n=>{
   p.steps.push(n)
   if(p.steps.length===2&&waiting!==undefined){use(waiting);return}
   save();render(true)
 }
 if(level<2){(level?['滴几滴水','喷一层雾']:['映着星光','晒晒暖灯']).forEach((s,n)=>action(s,()=>grow(n)))}
 else if(level===2){action('让它听风',()=>use(3))}
 else{
   const play=action('回看生长',()=>{
     play.textContent='结束回看'
     replay(()=>{play.textContent='回看生长';$('line').textContent=originals[p.steps[2]][5]})
   })
   action('给它取名',rename)
 }
 $('plant').setAttribute('aria-label',level===3?'轻碰花朵':'轻碰叶片')
}
function touch(){
 const p=pots[at],n=p.steps[2]
 touchPlant()
 if(n===undefined){$('line').textContent=['它朝你的手指靠了靠。','新叶上，有一粒小水珠。','好像有什么东西，藏在花苞里。'][p.steps.length];return}

 if(n<3)story(n,originals[n][6]);else $('line').textContent=originals[n][6]
 if(n===2)sound(true)

}
$('plant').onclick=()=>touch()
let counter=0,stage='idle',timer,start,work=false
const msg=t=>$('reply').textContent=t
function reset(){
 clearTimeout(timer);counter=0;stage='idle';$('lamp').classList.remove('on')
 msg(won?'又是你。\n这次我可不让你了。':'正在维修，请勿按动。')
}
function challenge(){
 stage='wait';msg('绿灯一亮就按。\n看看咱俩谁快。')
 timer=setTimeout(()=>{
  stage='lit';$('lamp').classList.add('on');msg('就是现在！');start=performance.now()
  timer=setTimeout(()=>finish('睡着了？\n我把灯关了。'),9500)
 },1900+Math.random()*2700)
}
function finish(t){
 clearTimeout(timer);$('lamp').classList.remove('on');stage='again';msg(t+'\n再按一次，重来。')
}
$('push').onclick=()=>{
 const t=performance.now()
 sound()
 if(stage==='wait')return finish('还没亮呢。你抢跑了。')
 if(stage==='lit'){
 const ms=Math.round(t-start)
 if(ms<=470){won=true;save()}
 return finish(ms+' 毫秒。'+(ms<=470?'你赢了！':'我先按到了。'))
 }
 if(stage==='again'||won)return challenge()
 if(++counter===5)return challenge()
 msg(['','已报修。','已经有人报修了。','刚才报修的那个人，\n也是你。','……你也睡不着？'][counter])
}
$('reset').onclick=()=>{won=false;save();reset()}
function showSound(){$('audio').textContent=muted?'声音关':'声音开';$('audio').setAttribute('aria-pressed',String(!muted))}
$('audio').onclick=()=>{muted=!muted;save();showSound();sound()}
function route(){
 work=location.hash==='#repair';reset()
 document.querySelector('main').classList.toggle('work',work)
 $('room').textContent=work?'维修间':'植物培养室';document.title='地球方向 · '+$('room').textContent
 $('green').hidden=work;$('fix').hidden=!work;$('shelf').hidden=work;$('detail').hidden=work
 $('switch').textContent=work?'植物培养室':'维修间'
 if(dialog.open)dialog.close()
 rest(work);if(!work)render()
 if(location.hash==='#gallery')inspect(0);else if(gallery.open)gallery.close()
}
$('switch').onclick=()=>location.hash=work?'garden':'repair'
window.addEventListener('hashchange',route)
document.addEventListener('visibilitychange',()=>{if(document.hidden&&['wait','lit'].includes(stage))finish('你回来了。')})
save();showSound();route()
