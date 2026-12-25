// 놀이 규칙(화면 없이도 돈다: tools/balance.mjs가 이 파일로 승률을 잰다)
export const RUN=440,EDGE=2.2,VAN=.57;
export const FOODS={apple:{r:.5,size:1},avocado:{r:.42,size:1.15},kiwi:{r:.42,size:1.1},pome:{r:.52,size:1.05},bun:{r:.6,size:1.05},onion:{r:.45,size:1.05},croissant:{r:.6,size:1},banana:{r:.62,size:.95},sweet:{r:.42,size:1.3},cake:{r:.68,size:1}};
const K=Object.keys(FOODS);
export function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const mix=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export function create(seed){
  const R=rng(seed),rows=[];let s=30,safe=0;
  while(s<RUN-14){
    const p=s/RUN,gap=mix(13.5,9.4,p);safe=clamp(safe+(R()-.5)*2*mix(1.6,2.6,p),-1.9,1.9);
    const n=R()<mix(0,.42,p)?3:R()<mix(.3,.9,p)?2:1,row={s,safe,items:[],on:false};
    for(let i=0;i<n;i++)for(let k=0;k<14;k++){
      const type=K[R()*K.length|0],r=FOODS[type].r,u=(R()*2-1)*2.5;
      if(Math.abs(u-safe)<VAN+r+.16||row.items.some(q=>Math.abs(q.u-u)<q.r+r+.05))continue;
      row.items.push({type,r,u,ds:(R()-.5)*1.4,rot:R()*6.28,spin:(R()-.5)*9});break}
    rows.push(row);s+=gap+R()*2}
  return{seed,rows,foods:[],s:0,u:0,vu:0,v:7,t:0,lives:3,hits:0,near:0,boost:0,safeT:0,over:null,ev:[]}}
export function step(g,dt,target){
  g.ev.length=0;if(g.over)return g;g.t+=dt;const p=g.s/RUN;
  const want=mix(9.6,12.6,p)+(g.boost>0?2.5:0);g.boost=Math.max(0,g.boost-dt);g.safeT=Math.max(0,g.safeT-dt);
  g.v+=clamp(want-g.v,-14*dt,6*dt);const ps=g.s;g.s+=g.v*dt;
  target=clamp(target,-EDGE,EDGE);const vu=clamp((target-g.u)*9,-5.4,5.4);g.vu+=(vu-g.vu)*Math.min(1,dt*14);g.u=clamp(g.u+g.vu*dt,-EDGE,EDGE);
  for(const w of g.rows)if(!w.on&&w.s-g.s<mix(25,22,p)){w.on=true;
    // 첫 음식은 카트가 지금 달리는 줄을 노린다(빠져나갈 길은 늘 남긴다)
    if(w.items[0]&&Math.abs(g.u-w.safe)>VAN+w.items[0].r+.16&&w.items.every((q,i)=>!i||Math.abs(q.u-g.u)>q.r+w.items[0].r+.05))w.items[0].u=g.u;
    w.items.forEach((q,i)=>{g.foods.push({...q,s:w.s+q.ds,delay:i*.16,h:15,vh:-3,land:false,age:0,passed:false,hit:false,id:g.foods.length});});g.ev.push(["fall"])}
  for(const f of g.foods){
    if(f.gone)continue;if(f.delay>0){f.delay-=dt;continue}
    f.age+=dt;
    if(f.hit){f.vh-=20*dt;f.h+=f.vh*dt;f.s+=f.vs*dt;f.u+=f.vx*dt;if(f.h<0){f.h=0;f.vh*=-.4;f.vs*=.7;f.vx*=.7}}
    else if(!f.still){f.vh-=20*dt;f.h+=f.vh*dt;if(f.h<=0){f.h=0;if(!f.land){f.land=true;g.ev.push(["land",f])}f.vh=-f.vh*.34;if(f.vh<.9){f.vh=0;f.still=true}}}
    if(!f.hit&&!f.passed){const ds=f.s-g.s,du=Math.abs(f.u-g.u),e=f.r*.82;
      if(ds<1.08+e&&ds>-1.08-e&&du<VAN*.94+e&&f.h<1.25&&g.safeT<=0){f.hit=true;f.vh=5+g.v*.15;f.vs=g.v*1.25+3;f.vx=(f.u-g.u)*4+(f.u>g.u?1.5:-1.5);g.lives--;g.hits++;g.v*=.45;g.boost=0;g.safeT=1.5;g.ev.push(["hit",f]);if(g.lives<=0){g.over="fail";g.ev.push(["fail"]);return g}}
      else if(ds<-1.1-e){f.passed=true;if(du<VAN+f.r+.3&&g.safeT<=0&&f.h<1.25){g.near++;g.boost=.9;g.ev.push(["near",f])}}}
    if(f.s<g.s-9||f.s>g.s+60)f.gone=true}
  if(g.s>=RUN){g.over="win";g.ev.push(["win"])}
  return g}
