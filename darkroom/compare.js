import {exposures,labels,times,sample,preferred,select,renderer} from './stock.js?v=silver5'
import {paper,printAssets} from './film.js?v=silver5'
const $=id=>document.getElementById(id)
const prints=['A','B'], names={A:'原版',B:'新版'}
const time=times.indexOf(Number(location.hash.slice(1)))
let index=time<0?times.indexOf(28800):time,stock='A',version=0,objectURL
const preview=$('loupe'),large=$('large'),frame=$('frame')
function draw(c,id){
 const p=sample(times[index],id)
 renderer(p)(c.getContext('2d'),{...p,width:c.width,height:c.height})
}
function prefer(){
 const value=preferred()
 for(const s of prints){
  $('use'+s).textContent=value===s?'✓ 已选用':'换用 '+s+' 纸'
  $('use'+s).setAttribute('aria-pressed',String(value===s))
 }
 $('note').textContent='轻点相片看细节。更换相纸从下一张生效。'
}
function develop(i){
 index=i
 $('trace').textContent=exposures[i].line
 for(const [n,b] of Array.from($('times').children).entries())b.setAttribute('aria-pressed',String(i===n))
 prints.forEach(s=>draw($('card'+s),s))
}
labels.forEach((label,i)=>{
 const b=document.createElement('button')
 b.textContent=label;b.onclick=()=>{history.replaceState(null,'','#'+times[i]);develop(i)}
 $('times').append(b)
})
for(const s of prints){
 const row=document.createElement('figure')
 row.innerHTML='<button class="photo" aria-label="近看 '+s+' 纸"><canvas id="card'+s+'" width="900" height="600"></canvas></button><figcaption class="under"><h2>'+s+'　'+names[s]+'</h2><button id="use'+s+'"></button></figcaption>'
 $('pair').append(row)
 row.querySelector('.photo').onclick=()=>openPrint(s)
 $('use'+s).onclick=()=>{
  if(select(s))prefer()
  else $('note').textContent='浏览器未能记住选择，仍可查看两款样片。'
 }
}
async function openPrint(s){
 stock=s
 const p=sample(times[index],s),other=s==='A'?'B':'A'
 const token=++version
 $('fullLabel').textContent=s+'　'+names[s]+'　·　'+labels[index]
 $('swap').textContent='切换到 '+other+' 纸'
 if(!preview.open){
  frame.classList.remove('zoom');frame.setAttribute('aria-label','放大细节');preview.showModal()
 }
 draw(large,s)
 const save=$('download')
 save.removeAttribute('href');save.download='Earthward-'+s+'-'+p.seconds+'s.jpg'
 await printAssets
 if(token!==version)return
 paper({...p,sample:s+'    '+p.seconds+' s'},1800,renderer(p)).toBlob(blob=>{
  if(!blob||token!==version)return
  if(objectURL)URL.revokeObjectURL(objectURL)
  objectURL=URL.createObjectURL(blob);save.href=objectURL
 },'image/jpeg',.96)
}
$('close').onclick=()=>preview.close()
$('swap').onclick=()=>openPrint(stock==='A'?'B':'A')
frame.onclick=e=>{
 const r=large.getBoundingClientRect()
 const zoom=frame.classList.toggle('zoom')
 if(zoom)large.style.transformOrigin=e.detail?Math.max(0,Math.min(100,100*(e.clientX-r.x)/r.width))+'% '+Math.max(0,Math.min(100,100*(e.clientY-r.y)/r.height))+'%':'50% 50%'
 frame.setAttribute('aria-label',zoom?'缩小相片':'放大细节')
}
prefer();develop(index)
