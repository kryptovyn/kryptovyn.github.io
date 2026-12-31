// 포털(Playgama Bridge)과 게임 사이. 게임은 이 파일하고만 말을 주고받음. 포털이 아니면 브라우저 저장 그대로
const B=()=>window.bridge&&window.__portal?window.bridge:null,q=new URLSearchParams(location.search)
import {note,obj,isObj} from './safe.js'
const mem={},K='md3';let ok=false,due=0,held=null,reward=null,busy=Promise.resolve()
const flush=()=>{due=0;if(P.on&&ok)busy=B().storage.set([K],[JSON.stringify(mem)]).catch(()=>note('sv_no'))}
// 저장 슬롯 3개: 진행은 슬롯마다, 소리 · 화면 설정과 순위 기록은 같이 씀. 1번 슬롯은 처음 쓰던 이름 그대로
const OWN=/^(save|meta|ch|map|dif|em|tm|al|best|b_\d_\d|e_\d_\d)$/,put=(k,v)=>{try{localStorage.setItem('md3_'+k,v);return true}catch{note('sv_no');return false}},raw={get:k=>{if(P.on)return mem[k]??null;try{return localStorage.getItem('md3_'+k)}catch{return null}},keys:()=>{if(P.on)return Object.keys(mem);try{return Object.keys(localStorage).filter(k=>k.startsWith('md3_')).map(k=>k.slice(4))}catch{return[]}},set(k,v){if(P.on){mem[k]=v;return}put(k,v)},del(k){if(P.on){delete mem[k];return}try{localStorage.removeItem('md3_'+k)}catch{}}}
const sk=(k,n)=>n>1&&OWN.test(k)?`s${n}_${k}`:k;let cold=false
export const P={on:false,audio:true,ad:false,onAudio(){},onPause(){},fake:!window.__portal&&q.has('fakerank'),
async init(){const b=B();if(!b)return;b.engine??='javascript';try{b.engine='javascript';await b.initialize();this.on=true;this.audio=b.platform.isAudioEnabled!==false;const E=b.EVENT_NAME
b.platform.on(E.AUDIO_STATE_CHANGED,v=>{this.audio=v;this.onAudio()});b.platform.on(E.PAUSE_STATE_CHANGED,v=>this.onPause(v))
b.advertisement.on(E.INTERSTITIAL_STATE_CHANGED,s=>{if(s==='opened'){this.ad=true;this.onAudio()}else if(s==='closed'||s==='failed')this.adDone()})
b.advertisement.on(E.REWARDED_STATE_CHANGED,s=>{if(!reward)return;if(s==='opened'){reward.open=1;this.ad=true;this.onAudio()}else if(s==='rewarded'){reward.paid=1;if(reward.shut)this.paid()}else if(s==='closed'||s==='failed'){reward.shut=1;this.ad=false;this.onAudio();setTimeout(()=>this.paid(),500)}})}catch(e){console.warn('bridge',e)}
if(this.on){for(let i=0;i<3&&!ok;i++)try{const v=(await b.storage.get([K]))?.[0];const o=typeof v==='string'?obj(v):isObj(v)?v:null;if(o)Object.assign(mem,o);else if(v){mem['all_backup_'+Date.now()]=typeof v==='string'?v:JSON.stringify(v);note('sv_new')}ok=true}catch{await new Promise(r=>setTimeout(r,600))}
if(!ok)note('sv_no')
addEventListener('pagehide',()=>due&&(clearTimeout(due),flush()));document.addEventListener('visibilitychange',()=>document.hidden&&due&&(clearTimeout(due),flush()))}},
get slot(){const n=+raw.get('slot');return n===2||n===3?n:1},
slotData(n){const r={},p=n>1?`s${n}_`:'';for(const q of raw.keys())if(q.startsWith(p)&&OWN.test(q.slice(p.length)))r[q.slice(p.length)]=raw.get(q);return r},
allSlots(){const r={};for(const n of[1,2,3]){const d=this.slotData(n);if(Object.keys(d).length)r[n]=d}return r},
wipe(n){for(const k in this.slotData(n))raw.del(sk(k,n))},
// 바꾼 뒤에는 새로 엶. cold: 닫히면서 옛 진행이 새 슬롯에 덮어쓰이는 것 막기
async again(){cold=true;if(this.on){clearTimeout(due);flush();await busy}location.reload()},
useSlot(n){raw.set('slot',String(n));return this.again()},dropSlot(n){this.wipe(n);if(n===this.slot)return this.again();if(this.on&&!due)due=setTimeout(flush,800)},
putSlots(d){for(const n of[1,2,3]){this.wipe(n);for(const k in d[n]||{})if(OWN.test(k))raw.set(sk(k,n),d[n][k])}raw.set('slot',d[this.slot]?String(this.slot):Object.keys(d)[0]);return this.again()},
st:{get(k){k=sk(k,P.slot);if(P.on)return mem[k]??null;try{return localStorage.getItem('md3_'+k)}catch{return null}},set(k,v){if(cold)return;v=String(v);k=sk(k,P.slot);if(P.on){if(mem[k]===v)return;mem[k]=v;if(!due)due=setTimeout(flush,800);return}put(k,v)},
// 못 읽은 저장 원본을 <이름>_backup_<시각> 칸에 남김. 이름마다 최근 2개만(포털은 한 칸에 다 담아 용량이 작음)
backup(k,v){const b=sk(k,P.slot)+'_backup_',a=raw.keys().filter(q=>q.startsWith(b)).sort();while(a.length>1)raw.del(a.shift());raw.set(b+Date.now(),String(v));if(P.on&&!due)due=setTimeout(flush,800)}},
adDone(){this.ad=false;this.onAudio();const f=held;held=null;f?.()},
// 판과 판 사이 전면 광고. 지금 띄울지는 포털이 정하고, 무슨 일이 있어도 next는 한 번 실행
between(next){if(!this.on)return next();if(held)return;held=next;try{B().advertisement.showInterstitial()}catch{return this.adDone()}setTimeout(()=>{if(held===next&&!this.ad)this.adDone()},1500)},
get canPay(){try{return this.on&&!!B().advertisement.isRewardedSupported}catch{return false}},
rewarded(f){if(!this.canPay||reward)return;const r=reward={f};try{B().advertisement.showRewarded()}catch{return this.paid()}setTimeout(()=>{if(reward===r&&!r.open&&!r.shut)this.paid()},8000)},
paid(){const r=reward;if(!r)return;reward=null;this.ad=false;this.onAudio();r.f(!!r.paid)},
progress(n){try{this.on&&B().setGameLoadingProgress(Math.round(n))}catch{}},say(m){try{this.on&&B().platform.sendMessage(m)}catch{}},event(n,d){try{this.on&&B().analytics?.send?.(n,d)}catch{}},
lang(){try{return String(this.on?B().platform.language:navigator.language)}catch{return'en'}},
touch(){let d='';try{d=this.on?B().device.type:''}catch{}const c=matchMedia('(pointer:coarse)').matches;return d==='mobile'||d==='tablet'||c},
// 순위: in_game 직접 그림, native_popup 포털 창, '' 없음
get kind(){if(this.fake)return'in_game';try{const t=this.on?B().leaderboards.type:'';return t==='in_game'||t==='native_popup'?t:''}catch{return''}},
send(id,n){n=Math.floor(n);if(!(n>0)||!this.kind||this.fake)return;const o=obj(this.st.get('lb'))||{};if(o[id]>=n)return;o[id]=n;this.st.set('lb',JSON.stringify(o));busy=busy.then(()=>B().leaderboards.setScore(id,n)).catch(()=>{});delete cache[id]},
popup(id){try{B().leaderboards.showNativePopup(id).catch(()=>{})}catch{}},
get me(){if(this.fake)return'me';try{return B().player.id}catch{return null}},
async top(id){if(this.fake)return['Lena','Abcdefghijklmn','Kenji','Me','Zoë','Pablo'].map((name,i)=>({id:i===3?'me':'p'+i,name,score:/power/.test(id)?9120-i*1310:912-i*131,rank:i+1}));const c=cache[id];if(c&&Date.now()-c.t<6e4)return c.v;const v=await B().leaderboards.getEntries(id)||[];cache[id]={t:Date.now(),v};return v}}
const cache={}
if(/^(localhost|127\.)/.test(location.hostname))window.__P=P
