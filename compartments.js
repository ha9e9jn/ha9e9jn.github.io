// Return the cabin selector only. Work links resolve without JavaScript.
function compartments(){
 return '<details class="compartments"><summary aria-label="舱内导航"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/></svg>舱内</summary>'+
 '<nav aria-label="舱内区域"><a href="/#desk">工作台</a><a href="/night-bus">播放器</a><a href="/upstairs">放映室</a><a href="/#observatory">航行观测室</a><a href="/nursery/">植物培养室</a><a href="/darkroom/">星空暗房</a><button data-do="catalog">全部作品</button></nav></details>'
}
