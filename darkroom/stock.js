import {renderFilm as first} from './film.js?v=silver5'
import {renderFilm as second} from './gemini-film.js'
const key='earthward.darkroom.stock.1'
export const exposures=[
 {seconds:10,label:'10 秒',line:'刚打开快门，纸上落了几点星光。'},
 {seconds:180,label:'3 分钟',line:'仔细看，亮星身后有了短短的尾巴。'},
 {seconds:1800,label:'30 分钟',line:'再等一阵，星光就弯成了细细的弧。'},
 {seconds:28800,label:'8 小时',line:'一夜过去，纸上留下了星星走过的路。'},
 {seconds:259200,label:'3 天',line:'星光积得太多，相纸渐渐泛白。'}
]
export const times=exposures.map(e=>e.seconds),labels=exposures.map(e=>e.label)
export const sample=(seconds,stock)=>({seconds,seed:4703,zone:480,startMs:1798272000000,stock})
export function preferred(){
 try{return localStorage.getItem(key)==='B'?'B':'A'}catch{return 'A'}
}
export function select(stock){
 try{localStorage.setItem(key,stock);return preferred()===stock}catch{return false}
}
export const renderer=p=>p.stock==='B'?second:first
