// 무기 Lv.10 각성: 특화 · 균형 · 고유 셋 중 하나. 수치는 2D 판(scripts/data/awakenings.gd)과 같고 x 는 3D 에서의 새 움직임
import {lo} from './lang.js'
const R={crowd:'aura chain fireball flask laser meteor mine nova spark trail',control:'blizzard frost orbit',balanced:'boomerang icicle shuriken spore starburst sword whip',single:'crossbow knife lightning missile shotgun sting thunder wand'}
export const ROLE={};for(const k in R)for(const w of R[k].split(' '))ROLE[w]=k
const SPEC={single:{boss:1.6,dmg:1.25},crowd:{area:1.5,dmg:1.1},balanced:{dmg:1.45,area:1.1},control:{area:1.3,cd:.8}},ROUND={single:{pierce:1,area:1.2,dmg:1.15},crowd:{boss:2,dmg:1.15},balanced:{area:1.25,cd:.8},control:{dmg:1.7}}
export const SIG={
wand:{pierce:1,x:{hom:3},n:['마법탄 추적 · 관통 +1','Bolts home in · Pierce +1']},
knife:{x:{bn:2},n:['단검 튕김 +2','Knife bounces +2']},
crossbow:{x:{blast:35},n:['화살 폭발','Bolts explode']},
shotgun:{count:2,x:{spl:2},n:['산탄 +2 · 2갈래 분열','Pellets +2 · Split x2']},
shuriken:{x:{hom:2.5,bn:2},n:['수리검 추적 · 튕김 +2','Shuriken home in · Bounces +2']},
starburst:{x:{echo:1},n:['별 뿌리기 +1회','Bursts +1']},
missile:{x:{blast:28},n:['유도탄 폭발','Missiles explode']},
fireball:{area:1.2,x:{emb:4},n:['불씨 4개 추가 폭발','4 embers explode again']},
boomerang:{count:1,x:{lp:1},n:['부메랑 귀환 전 1바퀴 회전','Boomerangs loop once before returning']},
chain:{count:2,x:{fork:1},n:['번개 줄기 +1','Chains +1']},
laser:{x:{cross:1},n:['광선 4방향','Beams in 4 directions']},
lightning:{x:{blast:16},n:['벼락 범위 피해','Strikes blast around']},
meteor:{x:{burn:1.5},n:['운석 자리 불길','Impacts leave fire']},
mine:{x:{seek:110},n:['지뢰 추적','Mines seek']},
nova:{x:{echo:1},n:['충격파 +1 (더 넓게)','Wider second wave']},
orbit:{count:2,x:{br:.4},n:['구슬 고리가 커졌다 작아짐','Orb ring swells and shrinks']},
aura:{area:1.25,x:{chill:1},n:['오라 둔화','Aura slows']},
thunder:{x:{two:1},n:['벼락이 두 번 떨어짐','Each bolt strikes twice']},
spark:{count:1,x:{hom:2},n:['구체가 적을 쫓아감 · 구체 +1','Balls chase enemies · Balls +1']},
icicle:{x:{rows:1},n:['고드름 줄 3개','Three rows of icicles']},
blizzard:{area:1.2,x:{fz:1},n:['갇힌 적이 거의 멈춤','Caught enemies nearly stop']},
flask:{x:{gr:1},n:['웅덩이가 점점 넓어짐','Puddles spread']},
spore:{x:{hom:2},n:['포자가 적을 쫓아감','Spores chase enemies']},
sting:{x:{spl:2},n:['맞히면 2갈래로 갈라짐','Splits in two on hit']},
frost:{area:1.2,x:{fz:1},n:['빙결 강화','Deep freeze']},
trail:{x:{bst:1},n:['불길 꺼질 때 폭발','Fire patches explode']},
whip:{count:1,x:{ck:30},n:['채찍 끝 폭발','Lash tips explode']},
sword:{count:1,x:{wv:1},n:['검기 사거리 증가','Longer sword waves']}}
export const awk=(k,a)=>a==='spec'?SPEC[ROLE[k]]:a==='round'?ROUND[ROLE[k]]:SIG[k]
// 초각성(Lv.20): 특화 · 균형은 서로의 보너스까지, 고유는 자기 변화가 두 번 + 피해 1.3배
export function awx(k,a){const p=awk(k,a),q=a==='spec'?awk(k,'round'):a==='round'?awk(k,'spec'):p,o={};for(const f of['dmg','area','cd','boss'])if(p[f]||q[f])o[f]=(p[f]||1)*(q[f]||1);for(const f of['count','pierce'])if(p[f]||q[f])o[f]=(p[f]||0)+(q[f]||0);if(a==='sig')o.dmg=(o.dmg||1)*1.3;const x={};for(const s of a==='sig'?[p,p]:[p,q])for(const f in s.x||{})x[f]=typeof s.x[f]==='number'?(x[f]||0)+s.x[f]:s.x[f];if(Object.keys(x).length)o.x=x;return o}
export const supText=(k,a,i)=>a==='sig'?W.x2[i]+SIG[k].n[i]+'<br>'+W.d[i]+pc(1.3,1):awkText(k,a==='spec'?'round':'spec',i)
const pc=(v,b)=>`<b>${v>=b?'+':'-'}${Math.round(Math.abs(v/b-1)*100)}%</b>`
// 카드에 적는 줄. i 0 한국어 · 1 영어
export function awkText(k,a,i){const o=awk(k,a),l=[];if(o.n)l.push('<b>'+o.n[i]+'</b>');if(o.dmg)l.push(W.d[i]+pc(o.dmg,1));if(!o.n){if(o.boss)l.push(W.b[i]+pc(o.boss,1));if(o.pierce)l.push(W.p[i]+'<b>+'+o.pierce+'</b>')}if(o.area)l.push(W.a[i]+pc(o.area,1));if(o.cd)l.push(W.c[i]+pc(o.cd,1));if(o.n&&o.count)if(!/\+\d$/.test(o.n[i])||k==='sword')l.push(W.n[i]+'<b>+'+o.count+'</b>');return l.join('<br>')}
const W={x2:['두 배로: ','Twice over: '],d:['피해 ','Damage '],b:['보스 피해 ','Boss damage '],p:['관통 ','Pierce '],a:['범위 ','Area '],c:['재사용 대기시간 ','Cooldown '],n:['개수 ','Count ']}
lo(SIG,W)
