// 출석 보상 · 방치 보상(2D core/comeback.gd · ui/return_cards.gd)과 대기실 영웅 목표(2D ui/lobby_goals.gd)
const DAYS=[['g',100],['i',1,1],['g',200],['i',2,1],['g',300],['i',1,2],['i',1,3]],MAX=12*3600,LEAST=600,PER=7200
const today=()=>{const d=new Date;return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()},now=()=>Date.now()/1000|0
export function makeBack(o){const {GR,BG,IT,P,ic,t,L,IC,au}=o,S=GR.S,q=s=>document.querySelector(s),f=(k,...a)=>t(k).replace(/%[ds]/g,()=>a.shift())
S.att??={day:0,date:''}
const box=q('#bk'),pan=box.firstElementChild,goal=q('#goal')
let gone=S.ls?Math.min(MAX,Math.max(0,now()-S.ls)):0
const stamp=()=>{if(gone>=LEAST)return;S.ls=now();GR.save()}
setInterval(()=>{if(!document.hidden)stamp()},60000);addEventListener('visibilitychange',()=>{if(document.hidden)stamp()});stamp()
const due=()=>S.att.date===today()?0:S.att.day%7+1
const gears=(n,least)=>Array.from({length:n},()=>IT.roll({lv:IT.level(o.top()),least}))
const give=(g,L_)=>{BG.s.gold+=g;for(const i of L_)BG.add(o.ch(),i);for(const i of L_)GR.see('i',i.k);GR.save();BG.save();o.changed()}
const cut=()=>{const g=Math.floor(gone/3600*(30+30*o.wins())),c=Math.floor(gone/PER);return[g,c]}
const btn=(a,x,c='')=>`<button class="go big ${c}" data-b="${a}">${x}</button>`
const open=(h,k='')=>{pan.className='pan '+k;pan.innerHTML=h;box.classList.add('on')}
const got=(g,l)=>{au.lvl();open(`<h3>${t('bk_got')}</h3>${g?`<p class="bg">${ic('ui_coin')}<b>${g.toLocaleString()}</b></p>`:''}<div class="bi">${l.slice(0,8).map(i=>`<div style="--e:${IC[i.r]}">${ic('item_'+i.k)}<b>${IT.name(i,L())}</b></div>`).join('')}${l.length>8?`<em>+${l.length-8}</em>`:''}</div>${btn('next',t('bk_ok'))}`)}
const attend=d=>{const done=d===1?0:d-1;open(`<h3>${t('bk_day')}</h3><div class="ad">${DAYS.map((r,i)=>`<div class="${i<done?'done':i===d-1?'now':''}" style="--e:${r[0]==='i'?IC[r[2]]:'#ffd140'}"><small>${f('bk_dn',i+1)}</small>${ic(r[0]==='g'?'ui_coin':'ui_inventory')}<b>${r[0]==='g'?r[1]:'×'+r[1]}</b>${i<done?`<u>${t('bk_done')}</u>`:''}</div>`).join('')}</div>${btn('day',t('bk_take'))}`,'at')}
const away=()=>{const [g,c]=cut(),m=gone/60|0;open(`<h3>${t('bk_away')}</h3><p class="bt">${f('bk_hm',m/60|0,m%60)}<small>${t('bk_max')}</small></p><p class="bg">${ic('ui_coin')}<b>${g.toLocaleString()}</b></p>${c?`<p class="bg">${ic('ui_inventory')}<b>${f('bk_box',c)}</b></p>`:''}<div class="bb">${P.canPay?btn('two',t('bk_two'),'ad'):''}${btn('away',t('bk_take'))}</div>`)}
const take=k=>{const [g,c]=cut(),l=gears(c*k,0);give(g*k,l);gone=0;stamp();got(g*k,l)}
box.addEventListener('click',e=>{const b=e.target.closest('[data-b]');if(!b||b.disabled)return;au.ui();const a=b.dataset.b
if(a==='day'){const d=due();if(!d)return next();const r=DAYS[d-1],l=r[0]==='i'?gears(r[1],r[2]):[],g=r[0]==='g'?r[1]:0;S.att={day:d,date:today()};give(g,l);got(g,l)}
if(a==='away')take(1)
if(a==='two'){b.disabled=true;P.event('reward_ask',{type:'away2'});P.rewarded(ok=>{if(!ok){b.disabled=false;return}P.event('reward_paid',{type:'away2'});take(2)})}
if(a==='next')next()})
function next(){const d=due();if(d)return attend(d);if(gone>=LEAST&&cut()[0]>0)return away();box.classList.remove('on')}
goal.addEventListener('click',()=>{au.ui();const g=GR.goal();if(g){o.choose(g.i);GR.sel=g.k;GR.open('hero')}})
return{due,next,set gone(v){gone=v},
// 첫 판을 마친 뒤부터 뜸(처음엔 안내가 먼저)
show(){if(GR.S.tut&&S.tot.runs)next()},
goal(){const g=GR.goal();goal.classList.toggle('on',!!g&&!!S.tot.runs);if(!g)return;goal.innerHTML=`<span></span><div><b>${g.txt}</b><p><i style="width:${Math.min(100,g.have/g.need*100)}%"></i></p><small>${g.str}</small></div>`;const c=document.createElement('canvas'),s=o.pic(g.k);c.width=c.height=128;if(s)c.getContext('2d').drawImage(s,0,0);goal.firstChild.append(c)}}}
