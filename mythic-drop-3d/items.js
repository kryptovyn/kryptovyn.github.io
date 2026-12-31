// 아이템 규칙. 값은 2D의 items.gd · item_rolls.gd · item_sets.gd · power.gd 에서 그대로 옮김
export const VS=[1,1.4,1.9,2.4,3],WT=[52,31,12.5,4,.5],PIECES=[2,4,5,6]
const RM=[[1,1,1,1,1],[1,1,1.1,1.2,1.3],[1,1,1.2,1.3,1.5]],FALL=[0,0,6,5,2.5],EC=[0,0,0,1,3],MYTH=[['final_damage',1,.12],['damage_taken',1,-.09]]
const TREASURE=[.2,.3,.4],PITY=5,MAPC=.08,SETC=.3,CURC=.12,REF=[40,80,160,320,640],EXG=[0,150,400,1000,2500]
const W1={damage:10,final_damage:15,attack_speed:10,area:6,crit_chance:10,max_hp:4,defense:8,damage_taken:-8,healing:2,move_speed:5,pickup_range:1.5,projectile_speed:2,luck:3,magic_find:0,xp_gain:5,gold_gain:2,projectile_damage:5,area_damage:5,melee_damage:5,pierce_damage:5,physical_damage:5,fire_damage:4,ice_damage:4,lightning_damage:4,poison_damage:4}
const WP={regen:60,pierce_bonus:50,weapon_slots:300,offer_choices:150,dash_charges:100},FRAC=['crit_chance','defense','luck','magic_find'],BASE={max_hp:100,move_speed:220,pickup_range:80}
const EFP=120,SETP=80,STEPP=[250,600,900,1400],STACK=['hom','bn','fork','blast','rings','loops','seek','echo']
export function makeItems(D,rand=Math.random){
const rd=n=>rand()*n|0,pick=a=>a[rd(a.length)],EK=Object.keys(D.EF),CK=Object.keys(D.CUR),SK=Object.keys(D.SET),IK=Object.keys(D.I),plain=k=>!D.I[k].treasure&&D.I[k].map==null
const PLAIN=IK.filter(plain),r01=()=>Math.round(rand()*100)/100
const mult=(dif,ed,ad)=>RM[dif].map((v,i)=>v*(i>2?ed:1)*(i>1?ad:1)),tiers=(luck,mf,rm)=>{const w=WT.map((v,i)=>v*(i?luck:1)*(rm?.[i]??1));let below=w.reduce((a,b)=>a+b);const c=[1,0,0,0,0];for(let i=4;i>0;i--){const k=FALL[i];c[i]=Math.min(1,w[i]/below*(1+(k?mf*k/(mf+k):Math.max(0,mf))));below-=w[i]}return c}
const covers=(id,wk)=>{const s=D.SET[id],w=D.W[wk];return!!(s.all||s.weapons?.includes(wk)||s.tag&&w.t.includes(s.tag)||s.element&&s.element===w.e)}
const counts=worn=>{const c={};for(const i of worn)if(i?.st)c[i.st]=(c[i.st]||0)+1;return c}
const stepOf=n=>PIECES.filter(p=>n>=p).length
const randSet=(held,worn)=>{const c=counts(worn),w=SK.map(id=>(held.some(k=>covers(id,k))?D.SET[id].weapons?6:3:1)*(1+(c[id]||0)));let q=rand()*w.reduce((a,b)=>a+b);const i=w.findIndex(v=>(q-=v)<=0);return SK[i<0?SK.length-1:i]}
const PWC=new WeakMap,lines=k=>D.SL[D.I[k].s].length+(D.I[k].treasure?D.I[k].m.length:0)
const api={
// 바탕 아이템 k를 r등급으로 만든다. 줄 셋은 늘 붙고 q가 그 줄의 굴림(0~1)
make(k,r,lv=1,held=[],worn=[],st){const d=D.I[k];if(d.treasure)r=Math.max(r,3);const ef=[];if(d.sig){r=Math.max(r,2);ef.push(d.sig)}const n=EC[r]+(d.sig?1:0),pool=EK.filter(e=>!ef.includes(e));while(ef.length<n&&pool.length)ef.push(pool.splice(rd(pool.length),1)[0])
const i={k,r,s:d.s,lv,q:Array.from({length:lines(k)},r01)};if(ef.length)i.ef=ef;if(r>1&&plain(k))i.nm=[rd(20),rd(6)];if(st)i.st=st;else if(r>0&&!d.treasure&&rand()<SETC)i.st=randSet(held,worn);if(!st&&r>0&&rand()<CURC)i.cu=pick(CK);return i},
rarity(luck,mf,dif,ed=1,ad=1){const c=tiers(luck,mf,mult(dif,ed,ad));for(let i=4;i>0;i--)if(rand()<c[i])return i;return 0},
shares(luck,mf,dif,ed=1,ad=1){const c=tiers(luck,mf,mult(dif,ed,ad)),o=[];let l=1;for(let i=4;i>0;i--){o[i]=l*c[i];l-=o[i]}o[0]=l;return o},
roll({map=-1,luck=1,mf=0,dif=0,lv=1,held=[],worn=[],least=0,ed=1,ad=1}){const loc=IK.filter(k=>!D.I[k].treasure&&D.I[k].map===map),k=loc.length&&rand()<MAPC?pick(loc):pick(PLAIN);return api.make(k,Math.max(least,api.rarity(luck,mf,dif,ed,ad)),lv,held,worn)},
make1(r,lv){const i=api.make(pick(PLAIN),r,lv,[],[]);delete i.cu;return i},
treasure:(r,lv)=>api.make(pick(IK.filter(k=>D.I[k].treasure)),r,lv),
due:(dif,miss)=>miss>=PITY||rand()<TREASURE[dif],
level:(dif,endless=0)=>Math.min(99,1+dif*4+endless),
// 예전 저장의 장비(m만 있음)를 줄 셋 꼴로 바꾼다. 남아 있던 줄은 값에서 굴림을 거꾸로 구함
upgrade(i){const d=D.I[i.k],m=[...(i.m||[])];const own=d.treasure?d.m.map(()=>.5):[];if(d.treasure)m.splice(0,d.m.length);i.q=[...D.SL[d.s].map(([k,p,a,b])=>{const f=m.find(x=>x[0]===k&&x[1]===p);return f?Math.round(100*Math.max(0,Math.min(1,(f[2]/VS[i.r]-a)/(b-a))))/100:.5}),...own];i.lv=1;delete i.m;if(d.sig){i.r=Math.max(i.r,2);i.ef=[d.sig]}if(i.r>1&&plain(i.k))i.nm=[i.u%20|0,(i.u*7)%6|0];return i},
active(i,worn){if(!i.cu)return false;const f=worn.find(w=>w&&w.cu===i.cu);return!f||f===i||f.u!=null&&f.u===i.u},
scale:(i,act)=>(1+.04*((i.lv||1)-1))*(act&&i.cu?D.CUR[i.cu].b:1),
// 줄 하나하나의 [능력치, 퍼센트, 값]. 저주 줄은 따로 curse()
rows(i,act=true){const d=D.I[i.k],z=api.scale(i,act),o=D.SL[d.s].map(([k,p,a,b],n)=>[k,p,(a+(b-a)*i.q[n])*VS[i.r]*z]);if(d.treasure)d.m.forEach(([k,p,v],n)=>o.push([k,p,v*(1+.2*(i.q[o.length]??.5))*z]));return o},
mods(i,act=true){const o=api.rows(i,act);if(i.r===4)o.push(...MYTH);if(act&&i.cu)o.push(D.CUR[i.cu].m);return o},
quality:i=>Math.round(i.q.reduce((a,b)=>a+b)/i.q.length*100),
// 같은 장비 가운데 굴림이 위에서 몇 %인지(2D roll_better_share)
top(i){const n=i.q.length,s=i.q.reduce((a,b)=>a+b);let b=0,f=1;for(let k=1;k<=n;k++)f*=k;for(let k=0;k<=Math.floor(s)&&k<=n;k++){let c=1;for(let j=0;j<k;j++)c=c*(n-j)/(j+1);b+=(-1)**k*c*(s-k)**n}return Math.max(1,Math.round(100*Math.min(1,Math.max(0,1-b/f))))},
modPower([k,p,v]){if(WP[k])return v*WP[k];const w=W1[k]??3;return p||FRAC.includes(k)?v*100*w:v/(BASE[k]||1)*100*w},
power(i,act=true){if(!i)return 0;let c=PWC.get(i);if(!c)PWC.set(i,c=[]);return c[+act]??=api.power0(i,act)},
power0(i,act){let t=EFP*(i.ef?.length||0)+(i.st?SETP:0);for(const m of api.mods(i,act))t+=api.modPower(m);return Math.round(t)},
wornPower(a){let t=0;for(const i of a)if(i)t+=api.power(i,api.active(i,a));for(const n of Object.values(counts(a)))t+=STEPP[stepOf(n)-1]||0;return t},
// 고를 수 있는 장비에서 여섯 칸 조합을 찾는다. 칸마다 가장 센 것과 세트마다 모은 것에서 출발해 하나씩 바꿔 본다
bestWorn(items,now=[]){const by=Array.from({length:6},(_,k)=>items.filter(i=>i.s===k).sort((a,b)=>api.power(b)-api.power(a))),top=by.map(b=>b[0]||null),st=[top,Array.from({length:6},(_,k)=>now[k]||null)];for(const id of new Set(items.map(i=>i.st).filter(Boolean)))st.push(by.map((b,k)=>b.find(i=>i.st===id)||top[k]))
let best=null,bp=-1;for(const s of st){let a=[...s],p=api.wornPower(a),go=true;while(go){go=false;for(let k=0;k<6;k++)for(const i of by[k]){if(i===a[k])continue;const b=[...a];b[k]=i;const q=api.wornPower(b);if(q>p){a=b;p=q;go=true}}}if(p>bp+(best?.5:0)){best=a;bp=p}}return best},
counts,covers,stepOf,
// 낀 세트가 주는 것: 무기마다 더해질 값 · 능력치 · 특수 효과
sets(worn){const c=counts(worn),on=Object.entries(c).map(([id,n])=>[id,stepOf(n)]).filter(x=>x[1]),stats=[],ef=[];for(const[id,n]of on)for(const s of D.SET[id].st.slice(0,n)){if(s.stats)stats.push(...s.stats);if(s.effects)ef.push(...s.effects)}return{on,stats,ef}},
forWeapon(wk,on){const o={dmg:1,cd:1,add:{},mul:{},x:{}};for(const[id,n]of on){if(!covers(id,wk))continue;let dmg=1;const g={};for(const s of D.SET[id].st.slice(0,n)){dmg+=s.damage||0;o.cd*=s.cooldown||1;for(const k in s.add||{})o.add[k]=(o.add[k]||0)+s.add[k];for(const k in s.mul||{})o.mul[k]=(o.mul[k]||1)*s.mul[k];Object.assign(g,s.give)}o.dmg*=dmg;for(const k in g)o.x[k]=Math.max(o.x[k]||0,g[k])}return o},
// 세트가 준 것을 각성이 쓰는 이름으로 합친다
give(x,g){const o={...x},ad=(k,v)=>o[k]=(+o[k]||0)+v;for(const k in g){const v=g[k];if(k==='homing')ad('hom',v);else if(k==='bounce')ad('bn',v);else if(k==='split')o.spl=(o.spl||1)+v;else if(k==='loops')ad('lp',v);else if(k==='chill')o.chill=1;else if(k==='freeze')o.fz=1;else if(k==='burst')o.bst=o.bst||1;else if(STACK.includes(k))ad(k,v);else o[k]=Math.max(o[k]||0,v)}return o},
effects(worn,sets){const o={};for(const e of[...worn.flatMap(i=>i?.ef||[]),...sets.ef])o[e]=(o[e]||0)+1;return o},
// 재련: 줄 하나나 특수 효과 하나만 다시 굴린다. 맵 전용 효과는 그대로
parts:i=>[...i.q.map((_,n)=>'l'+n),...(i.ef||[]).map((e,n)=>D.I[i.k].sig===e&&n===0?null:'e'+n).filter(Boolean)],
forge:i=>Math.round(REF[i.r]*1.25**(i.rf||0)),
reforge(i,p){const n=+p.slice(1);if(p[0]==='l'){let v;do v=r01();while(v===i.q[n]);i.q[n]=v}else i.ef[n]=pick(EK.filter(e=>!i.ef.includes(e)));i.rf=(i.rf||0)+1;PWC.delete(i);return i},
exCost:r=>EXG[r],
exchange:(r,st,s,lv)=>api.make(pick(PLAIN.filter(k=>D.I[k].s===s)),r,lv,[],[],st),
name(i,L){const d=D.I[i.k];let n=d.n[L];if(i.st)n=D.SET[i.st].n[L]+' '+n;else if(i.nm)n=L?`${D.RF[i.nm[0]][L]} ${D.RL[i.s][i.nm[1]][L]}`:`${D.RF[i.nm[0]][L]}의 ${D.RL[i.s][i.nm[1]][L]}`;return i.cu?(L?'Cursed ':'저주받은 ')+n:n},
// 세트 단계 하나를 읽는 글 여러 줄로
stepText(id,n,L,{PA,line}){const s=D.SET[id].st[n],o=[],B=D.SB,f=(k,...a)=>{let x=B[k][L];for(const v of a)x=x.replace(/%[sd]/,v);x=x.replace('%%','%');o.push(x[0].toUpperCase()+x.slice(1))},pc=v=>(v<0?'-':'+')+Math.round(Math.abs(v)*100)+'%';if(!s)return o
if(s.damage)f('damage',pc(s.damage));if(s.cooldown)f('cooldown',pc(s.cooldown-1));for(const k in s.add||{})f('add',PA[k],s.add[k]);if(s.mul){const w=s.mul.radius||s.mul.range||s.mul.width;if(w)f('wide',pc(w-1));for(const k of['spin','life'])if(s.mul[k])f(k,pc(s.mul[k]-1))}for(const k in s.give||{}){f('give_'+k);if(k==='echo')o.push(o.pop().replace('+1','+'+s.give[k]))}for(const m of s.stats||[])o.push(line(m));for(const e of s.effects||[])o.push(`${D.EF[e].n[L]} (${D.EF[e].d[L]})`);return o},
scope(id,L,{TG,EL}){const s=D.SET[id];return s.weapons?s.weapons.map(k=>D.W[k].n[L]).join(' · '):s.all?D.SC.all[L]:s.tag?D.SC.tag[L].replace('%s',TG[s.tag]):D.SC.element[L].replace('%s',EL[s.element])}}
return api}
