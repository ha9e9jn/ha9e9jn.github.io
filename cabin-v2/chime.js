function test(ctx){
 const {state,scene,save,link,play}=ctx
 if(!state.due)state.due=2+Math.floor(Math.random()*2)
 const ring=++state.presses>=state.due
 if(ring){state.presses=0;state.due=0;state.heard=true}
 save();play(ring?'bell':'click')
 if(!ring){
   scene('维修记录 · 顾修',`<div class="noteplate"><span>门铃</span><strong>三个月零十二天</strong><p role="status">${state.presses===1?'按下去了。没响。':'老杜看了它一眼。'}</p></div><footer>${link('repair','翻开记录本')}<button data-do="press" class="primary">再按一下</button></footer>`,{press:()=>test(ctx)})
 }else{
   scene('维修记录 · 顾修',`<div class="noteplate"><span>门铃</span><strong>六……楼，到了。</strong><p>基础功能修复。<br>原声音功能未恢复。<br>存在其他声音可能。</p></div><footer>${link('repair','翻开记录本')}${link('lift','去六楼看看')}</footer>`)
 }
}
function screen(item,ctx){
 const {link,scene}=ctx
 const pair=item==='proof'?['我找你们，就是要你们证明我是对的。','proof','right']:['原来这么简单，我懂了。','answer','got']
 scene('一段通信',`<div class="noteplate"><span>文字记录</span><strong>${pair[0]}</strong></div><footer>${link(pair[1])}${link(pair[2])}</footer>`)
}
export const chime={
 label:'驾驶台下的灯条',items:{bell:'门铃',proof:'没错',got:'懂了'},
 view(item){return {name:item==='bell'?'一只坏门铃':'接听通信',art:'<span class="lamp" aria-hidden="true"></span>'}},
 open(item,ctx){
   if(item!=='bell')return screen(item,ctx)
   if(!Number.isInteger(ctx.state.presses))ctx.state.presses=0
   test(ctx)
 }
}
