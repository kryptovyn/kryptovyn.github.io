// 순위판(포털) + 첫 판 안내
import {P} from './portal.js'
export const BOARDS=['best_power','meadow_endless','graveyard_endless','inferno_endless','tundra_endless','desert_endless']
const esc=s=>String(s??'').replace(/[<>&"]/g,c=>'&#'+c.charCodeAt(0)+';')
export function makeBoards({t,maps,mmss,box,redraw}){let tab=0;const got={}
const pull=id=>P.top(id).then(v=>{const s=JSON.stringify(v);if(got[id]?.s!==s){got[id]={v,s};redraw()}}).catch(()=>{if(!got[id]){got[id]={v:[],s:''};redraw()}})
const val=(id,n)=>id==='best_power'?(+n).toLocaleString('en-US'):mmss(+n)
const rows=(id,n)=>{const a=got[id]?.v;if(!a)return`<p class="lbw">${t('load')}</p>`;if(!a.length)return`<p class="lbw">${t('none')}</p>`;const l=a.slice(0,n),m=a.find(r=>r.id===P.me);if(m&&!l.includes(m))l[l.length-1]=m;return l.map((r,i)=>`<p class="lbr${r.id===P.me?' me':''}"><i>${r.rank??i+1}</i><span>${esc(r.name||'Player')}</span><b>${val(id,r.score)}</b></p>`).join('')}
return{lobby(){const e=box();if(!e)return;const k=P.kind;e.classList.toggle('on',k==='in_game');if(k!=='in_game')return;pull(BOARDS[0]);e.innerHTML=`<h3>${t('lb')} · ${t('pw')}</h3>${rows(BOARDS[0],3)}`;const m=e.querySelector('.me')||e.querySelector('.lbr');m?.classList.add('sm')},
panel(){const k=P.kind;if(!k)return'';const id=BOARDS[tab];if(k==='in_game')pull(id);return`<div class="lb2"><nav>${BOARDS.map((b,i)=>`<button data-lb="${i}" class="${i===tab?'on':''}">${i?maps()[i-1]:t('pw')}</button>`).join('')}</nav>${k==='in_game'?rows(id,10):`<button class="go" data-lbp>${t('lb')}</button>`}</div>`},
tap(e){const b=e.target.closest?.('[data-lb]');if(b){tab=+b.dataset.lb;redraw();return 1}if(e.target.closest?.('[data-lbp]')){P.popup(BOARDS[tab]);return 1}}}}
// 첫 판에서 할 일을 하나씩. 하면 바로 다음으로
export function makeGuide({t,touch,G,h,done}){let i=0,w=0,mv=0,on=false,lx=0,ly=0;const el=document.createElement('div');el.id='tut';document.body.append(el)
const S=[{k:touch()?'tu_mt':'tu_m',ok:()=>mv>60,max:4},{k:touch()?'tu_dt':'tu_d',ref:'#bd',ok:()=>G().rs.dash>0,max:3},{k:touch()?'tu_st':'tu_s',ref:'#bs',ok:()=>G().scd>0,max:3}]
const show=()=>{document.querySelectorAll('.tuh').forEach(e=>e.classList.remove('tuh'));const s=S[i];if(!on||!s){el.classList.remove('on');return}el.textContent=t(s.k);el.classList.add('on');if(s.ref)document.querySelector(s.ref).classList.add('tuh')}
return{get on(){return on},start(){on=true;i=0;w=0;mv=0;lx=h().x;ly=h().y;show()},stop(){on=false;show()},tick(dt){if(!on)return;const p=h();mv+=Math.min(20,Math.hypot(p.x-lx,p.y-ly));lx=p.x;ly=p.y;w+=dt;const s=S[i];if(w>.15&&s.ok()||s.max&&w>s.max){i++;w=0;if(i>=S.length){on=false;done()}show()}}}}
