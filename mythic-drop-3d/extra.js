// 도우미 부르기(2D helper_call.gd · helper.gd)와 끝 화면 한마디(2D end_lines.gd)
import {lo} from './lang.js'
export const EL={
knight:{fell:['…다시.','…Again.'],lost:['다음엔 방패부터.','Shield first, next time.'],beat:['끝. 새가 기다려.','Done. The bird is waiting.'],found:['…무겁다. 좋다.','…Heavy. Good.']},
fire_mage:{fell:['벌써?! 나 아직 불도 안 켰는데!',"Already?! I hadn't even lit up!"],lost:['저 덩치, 다음엔 바비큐다!','That big guy is barbecue next time!'],beat:['봤어? 봤지? 다 탔어!','See that? All burnt!'],found:['이거 내 모자랑 어울리지 않아?',"Doesn't this go with my hat?"]},
frost_hunter:{fell:['서른한 발. 모자랐다.','Thirty-one arrows. Not enough.'],lost:['보스 왼쪽, 열두 걸음. 기억했다.','Boss, left side, twelve steps. Noted.'],beat:['이백네 발. 계획대로.','Two hundred four arrows. As planned.'],found:['차갑다. 마음에 든다.','Cold. I like it.']},
smith:{fell:['칼날이 무뎠어. 내 탓 아냐.','The blade was dull. Not my fault.'],lost:['저 갑옷, 이음새가 엉망이던데.','That armor had terrible seams.'],beat:['됐고. 일하러 가야지.','Fine. Back to work.'],found:['솜씨 좋네. …내가 더 잘 만들지만.',"Nice work. …I'd do better."]},
necromancer:{fell:['괜찮아, 뼈순아. 다시 일어나자.',"It's alright, Bony. We get up again."],lost:['다들 숨지 마. 나도 무서워.',"Don't hide, everyone. I'm scared too."],beat:['오늘 저녁은 뼈순이가 고른다.','Bony picks dinner tonight.'],found:['예쁘다. 해골들한테 보여 줘야지.',"Pretty. I'll show the skeletons."]},
gambler:{fell:['괜찮아, 대박은 원래 지는 데서 시작해.','Fine. Every streak starts with a loss.'],lost:['다음엔 두 배로 건다.','Next time, double or nothing.'],beat:['봤지? 동전은 늘 앞면이야.','Told you. Heads, every time.'],found:['잭팟! …이거 팔면 얼마지?','Jackpot! …What would this sell for?']}}
let last=''
export const endLine=(id,s,L)=>{const k=id+s;if(k===last){last='';return''}last=k;return EL[id][s][L]}
// 도우미: 30초 동안 옆에서 벰. 무적, 영웅에게서 650 넘게 안 떨어짐
export function makeHelper(o){const {S,P,near,foes,hit,big,say,ic,face,need,names,draw,ring,au,paint}=o;let b,a=null,g=0,used=0,st=0,wait=0,busy=0,who=0
const up=()=>{b=document.querySelector('#hc');b.addEventListener('pointerdown',e=>{e.stopPropagation();press()})}
const pick=()=>{const c=o.ch(),l=names.map((_,i)=>i).filter(i=>i!==c);who=l[Math.random()*l.length|0];need(names[who])}
const full=()=>P.canPay?st>0:g>=1
function call(){const h=o.h();used=1;b.className='';need(names[who]).then(()=>{a={x:h.x+70,y:h.y-20,t:0,cd:0,re:0,e:null,yaw:0,wt:0,mv:0,sw:9};h.hp=Math.max(h.hp,h.max*.7);o.shake(.8);near(a.x,a.y,420,(e,d)=>{const B=big(e);hit(e,e.max*(B?.08:1),'physical',null,(e.x-a.x)/(d||1)*(B?1:3),(e.y-a.y)/(d||1)*(B?1:3),{raw:1})});ring(a.x,a.y,420);au.win();say(o.t('h_join').replace('%s',o.name(who)))})}
function press(){if(busy||used||!full())return;if(!P.canPay)return call();busy=1;o.hold(true);P.event('reward_ask',{type:'helper'});P.rewarded(ok=>{busy=0;o.hold(false);if(ok){P.event('reward_paid',{type:'helper'});call()}})}
return{get on(){return!!a},get a(){return a},get full(){return full()},set(v){g=v},press,call,reset(){a=null;g=used=st=wait=busy=0;if(!b)up();b.className='';pick();paint(b,who)},lost(d,m){g=Math.min(1,g+d/m*.6)},
step(dt,t){const h=o.h();if(!used){if(P.canPay){if(st>0){if((st-=dt)<=0)wait=40}else if((wait-=dt)<=0&&t>=60&&h.hp<h.max*.4){st=15;au.lvl()}}else g=Math.min(1,g+dt/150)}
if(!a)return;a.t+=dt;a.sw+=dt;if(a.t>=30){a=null;return}
let px=a.x-h.x,py=a.y-h.y;if(Math.hypot(px,py)>900){a.x=h.x+70;a.y=h.y-20;a.e=null}
if((a.re-=dt)<=0||a.e?.dead){a.re=.25;a.e=foes(h.x,h.y,650)}
const e=a.e,tx=e?e.x-a.x:h.x+70-a.x,ty=e?e.y-a.y:h.y-20-a.y,d=Math.hypot(tx,ty)||1,s=e?e.r+20:26;a.mv=d>s?1:0;if(d>s){const v=Math.min(420*dt,d-s);a.x+=tx/d*v;a.y+=ty/d*v;a.wt+=dt*13}a.yaw=Math.atan2(tx,ty)
if((a.cd-=dt)<=0&&e&&d<e.r+28){a.cd=.3;a.sw=0;near(a.x,a.y,95,(q,l)=>hit(q,q.max*(big(q)?.03:.75),'physical',null,(q.x-a.x)/(l||1)*1.5,(q.y-a.y)/(l||1)*1.5,{raw:1}))}},
draw(dt){if(a)draw(names[who],a,dt)},
hud(play){if(!b)return;const ad=P.canPay,on=play&&!used&&(ad?st>0:1);b.classList.toggle('on',!!on);if(!on)return;b.classList.toggle('ad',ad);b.classList.toggle('full',full());b.style.setProperty('--g',(ad?st/15:g)*360+'deg')}}}

// 멈춤 화면 스탯(2D pause_menu.gd): 요약은 바뀐 것만, 상세는 전부. 더하기 초록 · 곱하기 주황
const SGR=[['damage','final_damage','attack_speed','area','crit_chance','projectile_speed','pierce_bonus'],['max_hp','regen','healing','defense','damage_taken','move_speed','dash_charges'],['pickup_range','xp_gain','gold_gain','luck','magic_find','weapon_slots','offer_choices'],['projectile_damage','area_damage','melee_damage','pierce_damage'],['physical_damage','fire_damage','ice_damage','lightning_damage','poison_damage']]
const SB={max_hp:100,move_speed:220,pickup_range:80,weapon_slots:5,offer_choices:3,dash_charges:2,regen:0,crit_chance:0,luck:0,magic_find:0,defense:0,pierce_bonus:0},SM=['final_damage','damage_taken',...SGR[3],...SGR[4]],SP_=['crit_chance','luck','magic_find','defense']
export function statHtml(o){const pc=v=>Math.round(v*100)+'%',n1=v=>Math.abs(v)>=10?Math.round(v):+v.toFixed(1),row=(c,a,b)=>`<p class="${c}"><span>${a}</span><b>${b}</b></p>`
const of=k=>{const b=SB[k]??1,v=o.s(k),ch=Math.abs(v-b)>.004,m=SM.includes(k);if(!ch&&!o.all)return'';return row(ch?m?'mu':'ad':'',o.SN[k],m?'×'+(+v.toFixed(2)):SP_.includes(k)||!(k in SB)?(k==='area'&&v>=1.6?'160% MAX':pc(v)):n1(v))}
const g=SGR.map((l,i)=>[i,l.map(of).join('')]).filter(q=>q[1])
return`${g.length?`<small class="lg"><i class="ad">■ ${o.t('s_add')}</i><i class="mu">■ ${o.t('s_mul')}</i></small>`:`<small class="lg">${o.t('s_non')}</small>`}${g.map(([i,h])=>`<h4>${o.t('sg'+i)}</h4><div>${h}</div>`).join('')}<h4>${o.t('s_find')}</h4><div>${row(o.amount>1?'mu':'',o.t('s_amt'),'×'+o.amount)}${row('',o.t('s_box'),pc(o.chest))}${o.shares.map((v,i)=>`<p style="color:${o.IC[i]}"><span>${o.IR[i]}</span><b>${(v*100).toFixed(1)}%</b></p>`).reverse().join('')}${o.ad?row('mu',o.t('s_ad'),`${o.ad/60|0}:${String(o.ad%60).padStart(2,0)}`):''}${o.nw?row('ad',o.t('s_new'),o.t('s_runs').replace('%s',o.nw)):''}</div>`}
lo(EL)
