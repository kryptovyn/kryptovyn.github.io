// 도감: 무기 · 패시브 · 아이템 · 옵션 표 · 속성 반응, 무기 싸움 미리보기 창
import {lo} from './lang.js'
import {WD} from './growtext.js'
const T={w:['무기','Weapons'],p:['패시브','Passives'],i:['아이템','Items'],a:['아이템 옵션','Item affixes'],r:['속성 반응','Reactions'],
watch:['▶ 미리보기','▶ Preview'],mark:['★ 각성 완료','★ Awakened before'],at:['10레벨  ▶  각성: ','Lv.10  ▶  Awakened: '],ev:['고유 각성','Signature awakening'],close:['닫기','Close'],max:['최대 Lv.','Max Lv.'],
ef:['특수 효과 (전설 이상, 맵 전용 아이템)','Special effects (legendary and above, map-only items)'],my:['신화 아이템 (하나마다)','Mythic items (each)'],cu:['저주 (희귀 이상 · 같은 저주는 하나만 적용)',"Curses (rare and above · duplicate curses don't stack)"],ist:['아이템 능력치','item stats'],map:['맵 전용 아이템','Map-only items'],tre:['보물','Treasures']}
const SLN=[['머리','Head'],['몸','Body'],['장신구','Charm'],['장갑','Gloves'],['신발','Boots'],['반지','Ring']]
const RE=[['감전','Electrocute','언 적 + 번개 · 피해 ×1.5','Chilled + lightning · damage x1.5','lightning'],['독 폭발','Toxic burst','중독된 적 + 불 · 남은 독 피해 ×1.5 폭발','Poisoned + fire · remaining poison x1.5 bursts','fire'],['깨짐','Shatter','언 적을 물리로 처치 · 그 적 최대 체력의 25%를 주변에 피해','Chilled + physical kill · 25% of max HP to nearby','ice']]
const RT=['shocking','burning','chilling']
lo(T,SLN,RE)
export function makeCodex(o){const {D2,ic,L,S}=o,t=k=>T[k][L()],tr=(a,b,c='')=>`<p class="cr"><b${c?` style="color:${c}"`:''}>${a}</b><span>${b}</span></p>`
const A={w:[D2.W,'weapon_'],p:[D2.P,'passive_'],i:[D2.I,'item_']},sel={},ml=m=>m.map(o.line).join(' · ')
// 값만: "최대 체력 +6" → "+6"
const val=q=>o.line(q).replace(/^.*?(?=[+-][\d.]+%?$)/,''),nm=q=>o.line(q).slice(0,-val(q).length).trim()
function detail(c,k){const i=L(),d=A[c][0][k];if(!S.seen[c].includes(k))return`<div class="cdd lk">${ic(A[c][1]+k)}<div><h2>???</h2></div></div>`
let b='',x='';if(c==='w'){b=`<p class="tg">${o.tags(k)}</p>${S.seen.a.includes(k)?`<p class="y">${t('mark')}</p>`:''}<p>${WD[k][i]}</p><p class="y">${t('at')}${o.sig(k)}</p>`;x=`<button class="gbt big" data-a="duel:${k}">${t('watch')}</button>`}
else if(c==='p')b=`<p>${ml(d.m)}${o.pmax(k)?` · ${t('max')}${o.pmax(k)}`:''}</p>`
else b=`<p>${SLN[d.s][i]}${d.map!=null?' · '+o.maps[d.map].n[i]:''}${d.sig?' · ★ '+D2.EF[d.sig].n[i]:''}</p><p>${ml(d.m||[])}</p>`
return`<div class="cdd">${ic(A[c][1]+k)}<div><h2>${d.n[i]}</h2>${b}</div>${x}</div>`}
const box=(h,c,b)=>`<div class="cx"><h3 style="color:${c}">${h}</h3>${b}</div>`
const V={a(){const i=L(),I=Object.entries(D2.I),tre=I.filter(q=>q[1].treasure).sort((a,b)=>a[1].s-b[1].s||(a[0]<b[0]?-1:1)),got=tre.filter(q=>S.seen.i.includes(q[0])).length
return`<div class="gg">${D2.SL.map((s,n)=>box(SLN[n][i],'#ffd95a',s.map(([k,p,a,b])=>tr(nm([k,p,a]),val([k,p,a])+' ~ '+val([k,p,b*3]))).join(''))).join('')}
${box(t('ef'),'#ffb84d',Object.values(D2.EF).map(e=>tr('★ '+e.n[i],e.d[i])).join(''))}
${box(t('my'),'#ff7a9c',o.myth.map(q=>tr(nm(q),val(q))).join(''))}
${box(t('cu'),'#ff8f8f',Object.values(D2.CUR).map(c=>tr('† '+c.n[i],`${o.line(c.m)} · ${t('ist')} ×${c.b}`)).join(''))}
${box(t('map'),'#ffd95a',I.filter(q=>q[1].map!=null).map(([,d])=>tr(d.n[i],`${o.maps[d.map].n[i]} · ★ ${D2.EF[d.sig].n[i]}`)).join(''))}
${box(`${t('tre')} ${got}/${tre.length}`,'#ffb84d',tre.map(([k,d])=>S.seen.i.includes(k)?`<div class="ct">${ic('item_'+k)}${tr(d.n[i],SLN[d.s][i]+' · '+ml(d.m))}</div>`:`<div class="ct lk">${ic('item_'+k)}${tr('???',SLN[d.s][i])}</div>`).join(''))}</div>`},
r(){const i=L();return`<div class="gg">${RE.map((r,n)=>`<div class="cdd">${ic(o.ric[n])}<div><h2 style="color:${o.EC[r[4]]}">${r[i]}</h2><p>${r[2+i]}</p></div></div>`).join('')}</div>`}}
const api={sel,view(c='w'){const i=L(),n=k=>A[k]?` <small>${S.seen[k].filter(x=>A[k][0][x]).length}/${Object.keys(A[k][0]).length}</small>`:''
const tb=`<div class="gt cdt">${['w','p','i','a','r'].map(k=>`<button data-a="cd:${k}" class="${k===c?'on':''}">${t(k)}${n(k)}</button>`).join('')}</div>`
if(!A[c])return tb+V[c]();const ks=Object.keys(A[c][0]),k=sel[c]??=ks.find(k=>S.seen[c].includes(k))||ks[0]
return`${tb}<div class="cdw"><div class="cds">${detail(c,k)}</div><div class="gi">${ks.map(q=>{const y=S.seen[c].includes(q);return`<button data-a="ck:${c}.${q}" class="${y?'':'lk'}${q===k?' on':''}">${ic(A[c][1]+q)}<small>${y?A[c][0][q].n[i]:'???'}</small></button>`}).join('')}</div></div>`},
// 싸움 창: 왼쪽 Lv.1, 오른쪽 각성. 그림은 game.js 의 duel 이 두 판을 번갈아 그림
fight(k){if(!S.seen.w.includes(k))return;const i=L(),e=document.createElement('div');e.id='duel';e.innerHTML=`<div class="db"><h2>${ic('weapon_'+k)}${D2.W[k].n[i]}</h2><div class="dp"><div><p>Lv.1</p><canvas></canvas></div><div><p class="y">${t('ev')} ▶ ${o.sig(k)}</p><canvas></canvas></div></div><button class="gbt big">${t('close')}</button></div>`
document.body.append(e);const stop=o.duel(k,[...e.querySelectorAll('canvas')]),shut=()=>{stop();e.remove();o.au.ui()}
e.addEventListener('click',q=>{if(q.target===e||q.target.closest('.gbt'))shut()});return shut}}
return api}
