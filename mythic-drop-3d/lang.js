// 언어 10개. 글 표는 [한국어, 영어] 짝이나 {ko:{},en:{}} 꼴이고, 한국어가 아닌 언어는 영어 자리에 그 언어 글을 끼움
import LT from './langtext.js'
export const LS=[['ko','한국어'],['en','English'],['ja','日本語'],['zh','简体中文'],['es','Español'],['pt','Português'],['fr','Français'],['de','Deutsch'],['ru','Русский'],['tr','Türkçe']]
const OR=['de','es','fr','ja','pt','ru','tr','zh'],HG=/[가-힣]/,sl=[];let now='en'
export const put=(o,k,v)=>{const i=OR.indexOf(now);o[k]=i<0?v:LT[v]?.[i]||v}
const add=(o,k,ko)=>{sl.push([o,k,o[k],ko]);put(o,k,o[k])}
const pair=(a,b)=>{for(const k in b)if(typeof b[k]==='string')add(b,k,a?.[k]);else if(b[k]&&typeof b[k]==='object')pair(a?.[k],b[k])}
export function lo(...T){const w=o=>{if(!o||typeof o!=='object')return;if(Array.isArray(o)){for(let i=0;i<o.length;i++){if(typeof o[i]==='string'&&HG.test(o[i])&&typeof o[i+1]==='string'&&!HG.test(o[i+1])){add(o,i+1,o[i]);i++}else w(o[i])}return}
if(o.ko&&o.en&&typeof o.en==='object'&&!(Array.isArray(o.en)&&typeof o.en[0]!=='string')){pair(o.ko,o.en);return}for(const k in o)w(o[k])};T.forEach(w);return T[0]}
export const tr=v=>{const o={};put(o,0,v);return o[0]}
export function setLang(l){now=l;for(const[o,k,v]of sl)put(o,k,v)}
export const slots=()=>sl.map(s=>[s[2],s[3]])
// 긴 말이 단추 밖으로 나가면 글자 크기만 축소(한국어 · 영어는 이미 맞춘 크기)
const tx=(b,f)=>{const w=document.createTreeWalker(b,4);let n;while(n=w.nextNode())if(n.data.trim()&&n.parentElement.getClientRects().length)f(n)},rg=globalThis.document?.createRange.bind(document)
export function over(b){const B=b.getBoundingClientRect();if(!B.width)return 0;const r=rg();let o=0;tx(b,n=>{r.selectNodeContents(n);for(const q of r.getClientRects())o=Math.max(o,B.left+4-q.left,q.right-B.right+4,B.top-q.top-1,q.bottom-B.bottom-1)});return o}
export function fit(root){for(const b of root.querySelectorAll('button')){if(b.dataset.ft){b.dataset.ft='';b.querySelectorAll('[data-fz]').forEach(e=>{e.style.fontSize='';delete e.dataset.fz});b.style.fontSize=''}for(let i=0;i<10&&over(b)>.5;i++){const s=new Set;tx(b,n=>s.add(n.parentElement));const z=[...s].map(e=>[e,parseFloat(getComputedStyle(e).fontSize)]);for(const[e,q]of z){e.style.fontSize=Math.max(8.5,q*.92)+'px';if(e!==b)e.dataset.fz=1}b.dataset.ft=1}}}
export function autofit(ids,on){const w=new Set;let t=0;const go=()=>{t=0;if(on())w.forEach(fit);w.clear()},ask=e=>{w.add(e);t||(t=requestAnimationFrame(go))};for(const id of ids){const e=document.getElementById(id);if(e)new MutationObserver(()=>on()&&ask(e)).observe(e,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['class']})}addEventListener('resize',()=>ids.forEach(i=>{const e=document.getElementById(i);e&&ask(e)}));document.fonts?.ready.then(()=>ids.forEach(i=>{const e=document.getElementById(i);e&&ask(e)}))}
