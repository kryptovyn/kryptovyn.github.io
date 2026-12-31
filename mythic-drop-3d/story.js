// 이야기: 맵마다 시작 · 보스 등장 · 끝 세 번(묘지는 모르딘까지) 짧은 장면, 싸우는 동안은 머리 위 말풍선. 난이도마다 다른 이야기, 한 번 본 장면은 다시 안 나옴
// 줄거리: gamedev-kit/narrative/2026-12-30_mythic_drop_story_4act.md
// 한 줄 = [말하는 이, 한국어, 영어]. h 내 영웅 · 0~5 동료 · m 가까운 괴물 · b 보스 · q 땅울림
export const FRIEND=[3,4,1,2,5]
export const ST=[
// 노멀
[{a:[['h','마을이… 왜 이렇게 조용해?','Why is the village… so quiet?'],['m','쉿! 조용히 해!','Shh! Keep it down!'],['h','괴물이 말을 하네?','Monsters can talk?']],
b:[['b','조용히 하랬지! 자는 거 안 보여?',"I said quiet! Can't you see they're asleep?"],['h','내 친구들 어디 있어?','Where are my friends?'],['b','깨우면 안 된다니까!',"You can't wake them up!"]],
z:[[3,'아, 시끄러워. 누가 이렇게 두들겨?',"Ugh, so loud. Who's banging around?"],['h','살아 있었구나!',"You're alive!"],[3,'망치에 녹이 다 슬었네. 얼마나 잔 거야.','My hammer is all rust. How long was I out?'],['q','쿠르르…','Rumble…'],[3,'방금 땅이 울렸지?','Did the ground just shake?']]},
{a:[[3,'묘지에서 잘 사람이라면 딱 하나지.','Only one of us would nap in a graveyard.'],['m','쉿! 쉿!','Shh! Shh!'],[3,'저놈들은 왜 자꾸 조용히 하래?','Why do they keep shushing us?']],
c:[['b','깨우지 마! 내가 얼마나 힘들게 재웠는데!',"Don't wake them! Do you know how hard that was?"],['h','네가 재웠어? 왜?','You put them to sleep? Why?'],['b','그건 네가 제일 잘 알 텐데.','You of all people should know.']],
b:[['b','내 부하들 낮잠 시간이다. 발소리 줄여라.',"It's nap time for my troops. Walk softly."],['h','한 명만 깨우고 갈게.',"I'm only here to wake one."]],
z:[[4,'뼈순아, 벌써 아침이야?','Bony, is it morning already?'],['h','모르딘이 우리를 재웠대.','Mordin put us all to sleep.'],[4,'그럴 리가. 자장가 불러 주던 사람인데.','No way. He used to sing us lullabies.'],['q','쿠르르르…','Rumble, rumble…'],[4,'아까보다 크게 울려. 뼈순이가 떨어.',"Louder than before. Bony's shaking."]]},
{a:[[4,'이 더운 데서 잘 사람, 누군지 알겠다.','I know who would sleep somewhere this hot.'],['m','뛰지 마! 울린다고!',"Don't run! It echoes!"],['h','어디에 울려?','Echoes where?'],['m','…몰라도 돼.','…Never mind.']],
b:[['b','발밑에 뭐가 있는지 알고 뛰는 거냐?',"Do you know what's under your feet?"],['h','뭐가 있는데?','What is it?'],['b','모르면 돌아가!',"If you don't know, go home!"]],
z:[[1,'푸하! 잘 잤다! 누구부터 태울까?!','Whoa! Great nap! Who do I burn first?!'],['h','목소리 낮춰. 다들 조용히 하래.','Not so loud. Everyone keeps shushing me.'],[1,'조용히?! 난 그런 거 못 해!!',"Quiet?! I can't do quiet!!"],['q','쿠르르르릉!','RUMBLE!'],[1,'…방금 그거, 내 탓 아니지?',"…That wasn't me, right?"]]},
{a:[[1,'추워!! 왜 이런 데서 자는 거야?!','Freezing!! Who sleeps in a place like this?!'],['m','늦었어… 벌써 움직여.',"Too late… It's moving already."],['h','뭐가 움직이는데?','What is?']],
b:[['b','백 년 동안 내 천둥으로 덮어 왔다!','For a hundred years my thunder covered it!'],['h','뭘 덮어?','Covered what?'],['b','네 발소리.','Your footsteps.']],
z:[[2,'백 년하고 사흘. 잘 잤나.','A hundred years and three days. Slept well?'],['h','모르딘은 왜 우리를 재운 거야?','Why did Mordin put us to sleep?'],[2,'재워 달라고 한 건 너잖아.','You asked him to.'],['h','…내가?','…I did?'],[2,'땅속 벌레는 소리로 사냥해. 우린 그때 졌고.','The worm below hunts by sound. We lost to it once.'],[2,'네가 말했지. 다 같이 조용히 숨자고.','You said we should all hide and be quiet.'],['q','쿠르르르르릉!!','RUUUMBLE!!'],[2,'그런데 네가 네 번이나 크게 싸웠다.','And now you have fought four loud battles.']]},
{a:[['h','내가 깨웠으니까 내가 막을게.',"I woke it. I'll stop it."],[2,'여섯 중 다섯. 한 명은 여기 있다.','Five of six. The last one is here.'],['m','우리도 이제 숨을 데가 없어…',"We've got nowhere left to hide…"]],
b:[['q','콰과과광!!','CRAAASH!!'],[5,'자는 사람 밑에서 나오는 게 어딨어! 동전 다 쏟았잖아!',"Who comes up under a sleeping person! My coins!"],['h','다 모였지?','Everyone here?'],[2,'여섯. 이번엔 안 모자란다.','Six. Enough, this time.'],[3,'됐고, 때려.','Good. Now hit it.']],
z:[['m','…이제 떠들어도 돼?','…Can we be loud now?'],['h','응. 실컷 떠들어.','Yeah. As loud as you want.'],[1,'야호오오오!!','WOOHOOOO!!'],[5,'마을 땅은 동전으로 정하자. 앞면이면 반반.',"Let's flip for the village. Heads, we split it."],[4,'뼈순이는 다 같이 살고 싶대.','Bony wants us all to live together.'],['h','그래. 같이 살자.',"Okay. Let's do that."]]}],
// 나이트메어: 잠은 깼는데 꿈이 안 깼다
[{a:[['m','크르르… 조용히… 시켜…','Grr… make them… quiet…'],['h','어제까지 같이 밥 먹었잖아.','We had dinner together yesterday.'],[3,'눈이 이상해. 저거 잠꼬대야.',"Look at the eyes. It's sleepwalking."]],
b:[['b','이건 꿈이다… 너도 꿈이다…',"This is a dream… You're a dream…"],['h','깨워 줄게. 좀 아플 거야.',"I'll wake you up. It might sting."]],
z:[['m','…어? 나 뭐 했어?','…Huh? What did I do?'],[3,'자면서 싸웠어. 잠버릇 참 고약하네.','You fought in your sleep. Terrible habit.']]},
{a:[[4,'해골들이 밤마다 같은 꿈을 꾼대.','The skeletons share the same dream every night.'],[4,'모래가 목까지 차는 꿈.','Sand, up to their necks.']],
c:[['b','내가 건 잠이 악몽이 됐어! 미안!','My sleep spell turned into a nightmare! Sorry!'],['h','그럼 풀어.','Then undo it.'],['b','한 대 맞아야 풀려!','You have to hit me first!']],
b:[['b','모래가… 아래에서… 부른다…','The sand… calls… from below…'],['h','뭐라고 부르는데?','What does it say?']],
z:[[4,'꿈에서 누가 그랬대. 배고프다고.','Someone in the dream said it was hungry.'],['h','벌레는 우리가 잡았는데…','But we killed the worm…']]},
{a:[[1,'나도 그 꿈 꿨어!! 입이 엄청 컸어!!','I had that dream too!! A HUGE mouth!!'],['m','너희가 잡은 건… 작은 거야…','The one you killed… was the small one…']],
b:[['b','작은 게 울면 큰 게 깬다.','When the small one cries, the big one wakes.']],
z:[[1,'작은 거?! 그게 작은 거였다고?!','Small?! THAT was small?!']]},
{a:[[2,'우리가 잡은 벌레, 이빨이 스물두 개.','The worm we killed had twenty-two teeth.'],['h','그게 왜?','So?'],[2,'젖니였다.','Baby teeth.']],
b:[['b','얼음 밑까지 파고 왔다. 들리나?','It has dug under the ice. Can you hear it?']],
z:[['q','쿵… 쿵…','Thud… thud…'],[2,'두 마리다. 하나는 가깝고, 하나는 크다.','Two of them. One is close. One is big.']]},
{a:[[5,'내기하자. 새끼가 한 마리 더 있다에 전 재산.','I bet everything there is another baby.'],['h','안 해. 벌써 들려.','No bet. I can hear it.']],
b:[['b','엄… 마아…!','Ma… maaa…!'],[5,'방금 엄마 불렀지? 나만 들은 거 아니지?','Did it just call its mom? Not just me, right?']],
z:[['q','쿠우우우웅!!','BOOOOOM!!'],['h','…대답했어.','…She answered.'],[5,'이번 판은 판돈이 너무 큰데.','The stakes just got way too high.']]}],
// 헬: 엄마 벌레가 올라온다. 괴물 친구들이 말리려고 막아선다
[{a:[['m','가지 마. 이번엔 진짜 죽어.',"Don't go. This time you'll really die."],['h','안 가면 다 죽어.',"If I don't, everyone dies."],['m','그럼 우리부터 이기고 가!','Then beat us first!']],
b:[['b','나도 못 이기면서 그걸 잡겠다고?',"You can't beat me, and you want to fight her?"],['h','그래서 연습하러 왔어.',"That's why I came to practice."]],
z:[['m','…강해졌네. 꼭 돌아와.',"…You got strong. Come back, okay?"],[3,'무기 이리 내. 이번엔 제대로 벼려 줄게.','Hand me that weapon. A proper edge this time.']]},
{a:[[4,'해골들이 이제 안 잔대. 무서워도.',"The skeletons won't sleep now. Even scared."]],
c:[['b','다시 재워 줄까? 아무것도 모르게.','Want me to put you back to sleep? Know nothing?'],['h','이제 안 숨어.','No more hiding.'],['b','…그 말, 백 년 기다렸다.','…I waited a hundred years for that.']],
b:[['b','죽어 본 내가 하는 말이다. 가지 마라.',"Take it from someone who died. Don't go."],['h','갔다 와서 얘기해 줄게.',"I'll tell you about it when I'm back."]],
z:[[4,'뼈순이도 간대. 말렸는데 안 들어.',"Bony is coming too. I couldn't stop her."]]},
{a:[[1,'작전 있어!! 엄청 시끄럽게 해서 불러내자!!',"I've got a plan!! Get super loud and lure her out!!"],['h','처음으로 맞는 말이네.','First time you make sense.']],
b:[['b','그 작전에 내 불도 보태마. 날 버텨 낸다면!','My fire joins your plan. If you survive me!']],
z:[[1,'들었지?! 용이 우리 편이야!!','You heard?! The dragon is with us!!']]},
{a:[[2,'엄마 벌레, 천이백 걸음. 남은 화살, 아흔 발.','The mother: 1,200 steps long. My arrows: ninety.'],['h','모자라?','Not enough?'],[2,'그래서 너희까지 셌다.','So I counted all of you too.']],
b:[['b','백 년 전 네 얼굴엔 겁뿐이었지. 지금도 그런가?','A hundred years ago you were all fear. And now?']],
z:[['h','아직 무서워.',"I'm still scared."],[2,'나도. 그래도 여섯이다.','Me too. But there are six of us.']]},
{a:[['h','다들 들어! 이제 조용히 안 해도 돼!','Listen up! No more being quiet!'],[1,'그 말만 기다렸다아아!!',"I've been WAITING for that!!"],['m','우와아아아!!','RAAAAAH!!']],
b:[['b','누가… 내 아이를… 울렸나…','Who… made my child… cry…'],[5,'다 걸었어. 도망갈 차비도 안 남겼고.',"I'm all in. Didn't even save bus fare to run."],['h','가자!',"Let's go!"]],
z:[[4,'잠들었어. 이번엔 저쪽이.',"Asleep. Her, this time."],['m','만세에에!!','HOORAY!!'],['h','쉿! 조용히 해!','Shh! Keep it down!']]}]]
// 머리 위 말풍선(열두 글자 아래): 괴물이 말하고, 가끔 영웅이 받는다
export const BK=[[['쉿!','Shh!'],['조용히!','Quiet!'],['뛰지 마!','No running!'],['발끝으로!','Tiptoe!'],['다 깨겠다!',"You'll wake them!"],['듣는다고!','It hears you!']],[['졸려…','Sleepy…'],['여기 어디야…','Where am I…'],['배고프대…',"It's hungry…"],['모래가 와…','Sand is coming…']],[['가지 마!',"Don't go!"],['우리부터!','Us first!'],['안 봐준다!','No mercy!'],['다치지 마!',"Don't get hurt!"]]]
export const RE=[[['왜?','Why?'],['누가 자는데?',"Who's asleep?"],['너나 조용히 해.','You be quiet.']],[['일어나!','Wake up!'],['아침이야!',"It's morning!"]],[['갔다 올게!',"I'll be back!"],['비켜 줘.','Let me through.']]]
export const SK=['넘기기','Skip'],MN=['괴물','Monster']

export function makeStory(o){const {st,S,au}=o,$=q=>document.querySelector(q);let q=null,i=0,end=null,tx='',n=0,al=[],bt=14,bu=[],ri=0,wt=0
const key=()=>{const G=o.G();return`sv_${G.map}_${G.dif}`},seen=b=>(+st.get(key())||0)&b,mark=b=>st.set(key(),(+st.get(key())||0)|b)
const sp=w=>w===o.G().ch?0:w,near=()=>o.near(),L=()=>o.L()
const act=(w,x,y)=>{w=sp(w);let a=al.find(a=>a.w===w);if(!a){const h=o.h();o.need(w);a={w,x:x??h.x+55*(al.length%2?-1:1)*(1+(al.length>>1)*.8),y:y??h.y+(al.length>>1)*26,t:5,cd:.4+al.length*.13,yaw:0,wt:0,mv:0,sw:9};al.push(a);o.pop(a.x,a.y)}return a}
const face=(a,b)=>{a.yaw=Math.atan2(b.x-a.x,b.y-a.y)}
function show(){const G=o.G(),h=o.h(),l=q[i],w=l[0],e=$('#cut');tx=l[1+L()];n=0;wt=0;let nm='',c='#ffe08a',f=h,z=.62,k=null;e.classList.toggle('qk',w==='q')
if(w==='q'){G.shake=1.3;au.boom(1);z=.9}else if(w==='h'){nm=o.name(G.ch);c=o.col(G.ch);k=G.ch;f=h}else if(w==='b'||w==='m'){const b=w==='b'?G.boss||null:near();f=b||h;nm=w==='b'&&b?o.bn(b.k):MN[L()];c='#ff9c8a';if(b)z=w==='b'?.62+b.vis*.09:.5}else{const s=sp(w),a=act(s);face(a,h);nm=o.name(s);c=o.col(s);k=s;f=a}
G.foc={x:f.x,y:f.y,z};$('#cn_').textContent=nm;e.style.setProperty('--e',c);const p=$('#cf_');p.innerHTML='';const im=k!=null&&o.pic(k);p.hidden=!im;if(im){const v=document.createElement('canvas');v.width=v.height=128;v.getContext('2d').drawImage(im,0,0,128,128);p.append(v)}if(w!=='q')au.ui()}
function close(){const G=o.G(),f=end;q=null;G.hold=0;G.foc=null;o.h().inv=Math.max(o.h().inv,1.5);$('#cut').classList.remove('on');f?.()}
function next(){if(!q)return;if(n<tx.length){n=tx.length;$('#ct_').textContent=tx;return}if(++i>=q.length)close();else show()}
// b: 1 시작 · 2 보스 · 4 끝 · 8 모르딘
function play(k,b,f){const G=o.G(),d=ST[G.dif]?.[G.map]?.[k];if(!d||G.ed||api.off||G.demo||seen(b)){f?.();return false}mark(b);q=d;i=0;end=f;G.hold=1;bu.forEach(x=>x.e.remove());bu=[];$('#cut').classList.add('on');$('#sk_').textContent=SK[L()];show();return true}
const say=(w,p,s)=>{const e=document.createElement('b');e.className='sb_'+(w?' me':'');e.textContent=s;$('#play_').append(e);bu.push({e,p,t:0})}
$('#cut').addEventListener('pointerdown',e=>{e.stopPropagation();if(e.target.id==='sk_')close();else next()})
addEventListener('keydown',e=>{if(!q||o.G().mode!=='play')return;e.stopImmediatePropagation();e.preventDefault();if(e.repeat)return;if(e.code==='Escape')close();else if(/^(Space|Enter|Key[EW]|Arrow)/.test(e.code))next()},true)
const api={off:0,get on(){return!!q},play,all:()=>[0,1,2,3,4,5].filter(w=>w!==o.G().ch).forEach(w=>act(w)),
reset(){q=null;al=[];bt=14;ri=0;bu.forEach(x=>x.e.remove());bu=[];const G=o.G();G.hold=0;G.foc=null;$('#cut').classList.remove('on');[FRIEND[G.map],...G.map===4?[0,1,2,3,4]:G.map?[FRIEND[G.map-1]]:[]].forEach(w=>o.need(sp(w)))},
// 함께 싸우는 동료(마지막 맵): 보스를 둘러싸고 벰
step(dt){const G=o.G(),h=o.h(),b=G.boss;al.forEach((a,j)=>{a.sw+=dt;const big=b&&G.map===4&&!b.dead,g=j/al.length*6.28+G.t*.25,e=big||q?null:(a.e&&!a.e.dead&&(a.re-=dt)>0&&Math.hypot(a.e.x-h.x,a.e.y-h.y)<320?a.e:(a.re=.8,a.e=o.foe())),sd=j%2?-1:1,X=big?b.x+Math.cos(g)*(b.r+30):e?e.x+(a.x<e.x?-1:1)*(e.r+16):h.x+sd*(95+(j>>1)*50),Y=big?b.y+Math.sin(g)*(b.r+30):e?e.y+4:h.y-30+(j>>1)*45,x=X-a.x,y=Y-a.y,d=Math.hypot(x,y);a.mv=d>(e||big?14:a.mv?14:45)?1:0;if(a.mv){const v=Math.min(300*dt,d);a.x+=x/d*v;a.y+=y/d*v;a.wt+=dt*12;a.yaw=Math.atan2(x,y)}else if(big||e)face(a,big?b:e);if((a.cd-=dt)<=0&&(big||e)&&d<60){a.cd=.6;a.sw=0;big?o.hit(b,b.max*.0006,a):o.hit(e,e.max*(o.big(e)?.002:.35),a)}})
if(G.ed||api.off||G.boss||o.guide())return;if((bt-=dt)<=0){const m=near(),f=x=>x[Math.random()*x.length|0][L()];if(!m){bt=2;return}bt=16+Math.random()*10;say(0,m,f(BK[G.dif]));if(++ri%3===1)o.later(1.5,()=>say(1,h,f(RE[G.dif])))}},
draw(dt){al.forEach(a=>{if(q)a.mv=0;o.draw(a.w,a,dt)});if(q&&n<tx.length){wt+=dt*32;const m=Math.min(tx.length,wt|0);if(m!==n){n=m;$('#ct_').textContent=tx.slice(0,n)}}
bu=bu.filter(b=>{b.t+=dt;if(b.t>2.3||b.p.dead){b.e.remove();return false}let[x,y]=o.scr(b.p.x*S,(b.p.vis||2)*1.15+.5,b.p.y*S);if(b.e.offsetWidth){b.w=b.e.offsetWidth;b.h=b.e.offsetHeight}const pw=(b.w||160)/2+8,W=b.e.parentNode.clientWidth;if(x<-20||x>W+20||o.guide()){b.e.style.visibility='hidden';return true}b.e.style.visibility='';x=Math.max(pw,Math.min(W-pw,x));y=Math.max(y,(b.h||34)+(W>b.e.parentNode.clientHeight?62:96));b.e.style.transform=`translate(${x|0}px,${y|0}px) translate(-50%,-100%) scale(${Math.min(1,b.t*8)})`;return true})}}
return api}
