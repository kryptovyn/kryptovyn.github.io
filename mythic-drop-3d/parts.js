// 맨몸 하나 + 부품: 투구 · 어깨 · 갑옷 · 망토 · 무기 · 날개를 끼워 같은 줄의 등급을 만든다
import * as T from 'three';import {cape,CAPE} from './art.js';import {kit,KIT} from './knight.js'
const skull=x=>CAPE.p_necromancer.em(x),K=CAPE.p_knight
const capes={red:K,h:{...K,c:['#2f6fd0','#1c4691'],h:'#f7fbff',l:0x123062,em:null},gold:{...K,h:'#ffd257'},fire:{...K,c:['#ff7a1c','#c8240c'],h:'#ffe07a',l:0x7a1606,em:CAPE.p_fire_mage.em},death:{...K,c:['#4b2a86','#251048'],h:'#9a6cf0',l:0x170a30,em:skull},
m:CAPE.p_fire_mage,mg:{...CAPE.p_fire_mage,h:'#ffe07a'},ms:{...CAPE.p_fire_mage,c:['#5a35b0','#2c1666'],h:'#ffd257',l:0x1c0d44},sr:{...K,c:['#a83a1e','#6e1f10'],h:'#ffc63e',em:()=>{}},sf:{...K,c:['#ff7a1c','#c8240c'],h:'#ffe07a',l:0x7a1606,em:()=>{}},
n:CAPE.p_necromancer,ng:{...CAPE.p_necromancer,h:'#ffc63e'},nx:{...CAPE.p_necromancer,c:['#2a1c4a','#140c28'],h:'#7dff9a'},g:CAPE.p_gambler,gg:{...CAPE.p_gambler,h:'#ffc63e'},gm:{...CAPE.p_gambler,c:['#f0b52e','#b8780e'],h:'#5a3a12',l:0x6a430a}}
// 나머지 다섯: 투구 · 갑옷 · 장갑 등급(-1 없음 · 2 에픽 · 3 전설 · 4 신화) → 조각 · 망토
const HERO={
p_fire_mage:{u:(a,b,c)=>[a>3?'hat_star':a>1?'hat_g':'hat',a===3&&'hat_fire',b>3?'mantle_s':b>1?'mantle2':'mantle',b>3?'robe_s':b>1&&'robe','arm_r','flame',c>1?'arm_l2':'arm_l',c>1&&'flame_l',c>1&&'cuff',b===3&&'wing'],k:['m','m','mg','ms']},
p_frost_hunter:{u:(a,b,c)=>[a>3?'hood_i':a>1?'hood_g':'hood',a>2&&'crown',b>3?'coat_i':b>1?'coat_g':'coat','glove',b>0&&'clasp',b<2&&'quiver',c>3?'bow_ice':'bow',c>1&&'s_ice',b>2&&'wing'],k:[null,null,'h','h']},
p_smith:{u:(a,b,c)=>['arms','beard','goggles',b>3?'apron_l':b>1?'apron_g':'apron',b>3?'glove_l':'glove',c>3?'hammer_b':'hammer',a>2&&'gear',c>1&&'s_gold',b===3&&'wing'],k:[null,null,'sr','sf']},
p_necromancer:{u:(a,b,c)=>['arms',a>3?'hood_l':a>1?'hood_g':'hood',a>2&&'crown',b>3?'robe_l':b>1?'robe_g':'robe','clasp',c>3?'staff_m':'staff',c>3?'s_l':c>1&&'s_skull',b>2&&'wing'],k:['n','n','ng','nx']},
p_gambler:{u:(a,b,c)=>['arms','cuff','collar',a===3?'crown':a>3?'hat_a':a>1?'hat_g':'hat',a===3&&'dice_c','dice',b>3?'bow_a':'bow',b>3?'vest_a':b>1?'vest_g':b>-1&&'vest',c>1&&'s_card',c>2&&'coins',b===3&&'cards'],k:['g','g','gg','gm']}}
const HK=Object.keys(KIT).filter(n=>n!=='body'),list=k=>{if(k==='p_knight')return HK;const s=new Set;for(let a=-1;a<5;a++)for(let b=-1;b<5;b++)for(let c=-1;c<5;c++)for(const n of HERO[k].u(a,b,c))n&&s.add(n);return[...s]}
export const HEROES=['p_knight',...Object.keys(HERO)]
export const RANKS={
knight:{ko:'기사',use:['kn_h_steel','kn_w_sword','kn_shield'],cape:'red'},
knight_rare:{ko:'희귀',use:['kn_h_steel','kn_w_sword'],mail:['#b9c4d4','#7f8da3'],cape:'red'},
knight_epic:{ko:'에픽',use:['kn_h_steel','kn_s_gold','kn_w_sword'],mail:['#b9c4d4','#f4b73a'],cape:'gold'},
knight_legend:{ko:'전설',use:['kn_h_steel','kn_crown','kn_s_gold','kn_wing','kn_w_sword'],mail:['#d5dbe6','#ffc63e'],cape:'gold'},
myth_flame_knight:{ko:'신화',use:['kn_h_flame','kn_s_flame','kn_w_flame'],mail:['#c22a1c','#ffb52e'],cape:'fire'},
myth_death_knight:{ko:'신화',use:['kn_h_death','kn_s_skull','kn_w_death'],mail:['#3d2a66','#8d62e0'],cape:'death'}}
const MK={red:'steel',gold:'gold',fire:'flame',death:'death'}
export async function knight(rank){const R=RANKS[rank],Q=await kit(),G=new T.Group,parts=[],add=n=>{const o=Q.make(n);o.name=n;G.add(o);parts.push(o)};G.add(Q.make('body'));if(R.mail)add('kn_m_'+MK[R.cape]);for(const n of R.use)add(n==='kn_h_steel'&&R.cape==='gold'?'kn_h_gold':n);const C=cape(G,Q.cl,{...capes[R.cape],top:.42});C.G.name='cape';parts.push(C.G);return{G,parts,C}}
// 게임 안 기사: 낀 장비(투구 0 · 갑옷 1 · 장갑 3 · 반지 5) 등급 = 부품. herd · cape 자리에 꽂음
const HOT=/dragon|titan|king|phoenix|ember/,set=i=>HOT.test(i.k)?'flame':'death'
export function dress(g,who='p_knight'){const[a,b,,c,,d]=g,R=i=>i?i.r:-1;if(who!=='p_knight'){const h=HERO[who],i=Math.max(0,R(b)-1);return{u:h.u(R(a),R(b),R(c)).filter(Boolean),cape:h.k[i]}}const u=[],m4=i=>R(i)===4
if(m4(a))u.push('kn_h_'+set(a));else{u.push(R(a)>=2?'kn_h_gold':'kn_h_steel');if(R(a)===3)u.push('kn_crown')}
if(m4(c))u.push(set(c)==='flame'?'kn_s_flame':'kn_s_skull');else if(R(c)>=2)u.push('kn_s_gold')
if(R(b)===3)u.push('kn_wing')
const w=m4(c)?c:m4(d)?d:null;u.push(w?'kn_w_'+set(w):'kn_w_sword');if(!w&&R(c)<2)u.push('kn_shield')
const mail=m4(b)?RANKS[set(b)==='flame'?'myth_flame_knight':'myth_death_knight'].mail:b?RANKS[['knight_rare','knight_rare','knight_epic','knight_legend'][b.r]].mail:null
if(b)u.push('kn_m_'+(m4(b)?set(b):R(b)>=2?'gold':'steel'));return{u,mail,cape:m4(b)?(set(b)==='flame'?'fire':'death'):R(b)>=2?'gold':'red'}}
// 카메라가 높이서 내려다볼수록 몸을 카메라 쪽으로 젖힌다(투구 윗면만 보이지 않게). 발 자리는 그대로. 등을 보일 때는 젖히지 않아야 망토가 보인다
export const LEAN={cam:null,k:.9,from:.3};const lx=new T.Vector3,lq=new T.Vector3
function lean(o,x,y,z,yaw){const c=LEAN.cam;if(!c)return;const e=c.matrixWorld.elements,a=Math.max(0,Math.asin(Math.min(1,Math.max(-1,e[9])))-LEAN.from)*LEAN.k*(.5+.5*(Math.sin(yaw)*e[8]+Math.cos(yaw)*e[10])/Math.hypot(e[8],e[10]));o.quaternion.setFromAxisAngle(lx.set(e[0],e[1],e[2]).normalize(),-a);lq.set(x,y,z);o.position.copy(lq).sub(lq.clone().applyQuaternion(o.quaternion))}
export async function hero(sc,gear,who='p_knight',half=false){const Q=await kit(who==='p_knight'?0:who),b=Q.cl,G=new T.Group,Z=new T.Group,P={},CP={},mt=new Set,look=o=>{o.visible=false;o.traverse(q=>{if(q.isMesh){q.castShadow=true;q.frustumCulled=false;mt.add(q.material)}});G.add(o);return o};for(const n of list(who))P[n]=look(Q.make(n));const bd=look(Q.make('body'));bd.visible=true;const face=who==='p_knight'&&bd.children.find(o=>o.name==='face');G.rotation.order='YXZ';Z.add(G);sc.add(Z)
let key=null,D,used=false;const wear=()=>{const g=gear(),k=g.map(i=>i?i.k+i.r:0).join();if(k===key)return;key=k;D=dress(g,who);for(const n in P)P[n].visible=D.u.includes(n);if(face)face.visible=!D.u.includes('kn_h_death');}
wear();return{G,herd:{m:G,add(x,y,z,sx,sy,yaw,pit=0,rol=0,f=null){wear();used=true;lean(Z,x,y,z,yaw);G.position.set(x,y,z);G.scale.set(sx,sy,sx);G.rotation.set(pit,yaw,rol);for(const m of mt)f?m.emissive.setRGB(f[0]*f[3]*.6,f[1]*f[3]*.6,f[2]*f[3]*.6):m.emissive.setRGB(0,0,0)},end(){G.visible=used;used=false}},cape:{set(...a){wear();if(D.cape)(CP[D.cape]??=cape(Z,b,{...capes[D.cape],half,top:.42})).set(...a)},end(){for(const n in CP)CP[n].end()}}}}
