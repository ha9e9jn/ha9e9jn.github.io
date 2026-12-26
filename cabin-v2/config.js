// The keys double as slots. Removing an import and its entry uninstalls that slot.
import { post } from './post.js'
import { chime } from './chime.js'
export const slots = { post, chime }
export const defaults = { post: 'letter', chime: 'bell', sound: true }
export const works = {
 judgment: ['判断之后 · 第三节','/after-judgment/1/#p10'],
 seven: ['七日和解请求','/world-echo/2/#p56'],
 old: ['旧邮路里回来的东西','/old-post/'],
 night: ['我以为我还来得及','/night-bus/'],
 repair: ['门铃坏了三个月','/world-echo/1/#p76'],
 lift: ['六楼，到了','/sixth-floor/1/#p0'],
 proof: ['请证明我是对的','/world-echo/19/#p25'],
 right: ['它也说我没错','/also-right/'],
 got: ['I Got It（我懂了）','/i-got-it/'],
 answer: ['AI认知战 · 第一篇','/ai-cognition/1/#p2']
}
