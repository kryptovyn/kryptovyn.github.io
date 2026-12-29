// 창 크기 → 맞는 커튼. 크기 · 가격은 goods.json 한 곳에서만 고친다.
import * as T from 'three'
const $=i=>document.getElementById(i),G=await (await fetch('goods.json?v=1')).json(),won=n=>n.toLocaleString('ko-KR')+'원'
let kind='long',W=180,H=235,pick=0,shut=0,goal=0,touched=false
$('day').textContent=G.day
// 맞는 크기: 두 장 가로 >= 창 너비 1.5배, 세로는 잰 길이보다 1~15cm 짧은 것
function best(g){let r=null;for(const s of g.s){const thin=s[0]*2<W*1.5,long=s[1]>H-1,short=s[1]<H-15,bad=(thin?1e4+(W*1.5-s[0]*2)*10:0)+(long?2e3+(s[1]-H)*20:0)+(short?2e3+(H-s[1])*20:0),v=bad+s[2]/1e5
if(!r||v<r.v)r={v,s,why:short?'세로가 짧아요':long?(kind==='long'?'바닥에 끌려요':'세로가 길어요'):thin?'가로가 모자라요':''}}return r}
let B=[]
function list(auto){B=G.goods.map(best);const ok=B.map((b,i)=>b.why?-1:i).filter(i=>i>=0)
if(auto&&ok.length)pick=ok.reduce((a,i)=>B[i].s[2]<B[a].s[2]?i:a)
$('say').textContent=ok.length?`두 장을 더한 가로가 ${Math.ceil(W*1.5)}cm 이상이면 넉넉해요`:'이 네 상품에는 맞는 크기가 없어요. 맞춤 커튼을 찾아보세요.'
$('list').replaceChildren(...G.goods.map((g,i)=>{const b=B[i],li=document.createElement('li'),t=document.createElement('button');t.type='button';t.setAttribute('aria-pressed',i===pick)
const n=document.createElement('b'),d=document.createElement('small'),p=document.createElement('strong');n.textContent=g.n;d.textContent=`${b.s[0]}x${b.s[1]} · ${g.dark}`
if(b.why){p.className='no';p.textContent=b.why}else{p.textContent=won(b.s[2]);if(g.ship&&b.s[2]<30000){const s=document.createElement('i');s.textContent='배송비 '+won(g.ship);p.append(s)}}
t.append(n,p,d);t.onclick=()=>{pick=i;used();list();goal=1;label();cloth();go()};li.append(t);return li}))}
function used(){if(touched)return;touched=true;try{parent.postMessage({asak3d:'curtain'},'*')}catch{}}
function label(){$('open').textContent=goal?'커튼 열기':'커튼 닫기'}
// ---- 방
const cv=$('c'),R=new T.WebGLRenderer({canvas:cv,antialias:true});R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.ACESFilmicToneMapping
const S=new T.Scene(),C=new T.PerspectiveCamera(38,1,.1,40);S.background=new T.Color('#1b1a18')
const paint=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t}
let sd=7;const rnd=()=>(sd=sd*16807%2147483647)/2147483647
const wood=paint(1024,1024,(x,w,h)=>{for(let r=0;r<8;r++){let c=-rnd()*400;while(c<w){const L=380+rnd()*260,l=60+rnd()*9;x.fillStyle=`hsl(${29+rnd()*5} ${33+rnd()*7}% ${l}%)`;x.fillRect(c,r*128,L,128);for(let k=0;k<26;k++){x.strokeStyle=`rgba(92,58,28,${.03+rnd()*.07})`;x.beginPath();const y=r*128+rnd()*128;x.moveTo(c,y);x.bezierCurveTo(c+L*.3,y+rnd()*8-4,c+L*.6,y+rnd()*8-4,c+L,y);x.stroke()}x.fillStyle='rgba(60,38,20,.38)';x.fillRect(c,r*128,2,128);x.fillRect(c,r*128,L,2);c+=L}}});wood.repeat.set(3,8.4)
const weave=paint(128,128,(x,w,h)=>{x.fillStyle='#fff';x.fillRect(0,0,w,h);for(let i=0;i<128;i+=2){x.fillStyle=`rgba(0,0,0,${rnd()*.13})`;x.fillRect(i,0,1,h);x.fillStyle=`rgba(0,0,0,${rnd()*.1})`;x.fillRect(0,i,w,1)}})
const sky=paint(512,512,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#8fc0ea');g.addColorStop(.55,'#dcedf8');g.addColorStop(.62,'#e9f1ee');x.fillStyle=g;x.fillRect(0,0,w,h);for(let i=0;i<9;i++){const a=i*60-10,b=230+rnd()*70;x.fillStyle=`hsl(35 12% ${76+rnd()*8}%)`;x.fillRect(a,b,46,h);x.fillStyle='rgba(95,120,140,.5)';for(let y=b+10;y<430;y+=16)for(let k=0;k<4;k++)x.fillRect(a+5+k*10,y,6,8)}for(let i=0;i<90;i++){x.fillStyle=`hsl(${95+rnd()*25} 28% ${36+rnd()*16}%)`;x.beginPath();x.arc(rnd()*w,430+rnd()*80,16+rnd()*18,0,7);x.fill()}})
const mat=(c,o={})=>new T.MeshStandardMaterial({color:c,roughness:.9,...o})
const wall=mat('#e9e3d8'),white=mat('#f6f5f1',{roughness:.5}),iron=mat('#2c2a27',{roughness:.35,metalness:.6}),fabric=mat('#8b7c6c',{side:T.DoubleSide,map:weave,roughness:1,emissive:'#ffe0b0',emissiveIntensity:0}),floor=mat('#fff',{map:wood,roughness:.55}),out=new T.MeshBasicMaterial({map:sky,toneMapped:false})
const box=(w,h,d,x,y,z,m,cast=true,to=room)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=cast;o.receiveShadow=true;to.add(o);return o}
const sun=new T.DirectionalLight('#fff0d6',5.5);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);sun.shadow.bias=-.0006;sun.shadow.normalBias=.02;Object.assign(sun.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:.5,far:16});sun.position.set(-2.4,4.6,-5.2);sun.target.position.set(0,.6,.6);S.add(sun,sun.target)
const amb=new T.HemisphereLight('#f4f7ff','#c9a987',1),win=new T.PointLight('#eef4ff',6,9,1.6);S.add(amb,win)
let room=new T.Group(),panels=[],rodY=2.35;S.add(room)
function build(){S.remove(room);room.traverse(o=>o.geometry?.dispose());room=new T.Group();S.add(room);panels=[]
const w=W/100,long=kind==='long';rodY=long?H/100:H/100+.75;const top=rodY-.1,bot=long?.06:Math.max(.5,rodY-H/100+.12),rh=rodY+3,RW=w+7,h=top-bot,cy=(top+bot)/2
const sw=(RW-w)/2;box(sw,rh,.16,-(w+sw)/2,rh/2,-.08,wall);box(sw,rh,.16,(w+sw)/2,rh/2,-.08,wall);box(w,rh-top,.16,0,(rh+top)/2,-.08,wall);box(w,bot,.16,0,bot/2,-.08,wall)
const f=new T.Mesh(new T.PlaneGeometry(RW,14),floor);f.rotation.x=-Math.PI/2;f.position.z=7;f.receiveShadow=true;room.add(f)
for(const s of[-1,1]){box(.05,h,.1,s*(w/2-.025),cy,-.07,white);box(.05,h,.05,s*.025,cy,-.09+s*.02,white)}
box(w,.05,.1,0,top-.025,-.07,white);box(w,.05,.1,0,bot+.025,-.07,white);for(const s of[-1,1]){const q=(RW-w)/2-.0;box(q,.08,.015,s*(w/2+q/2),.04,.008,white)}if(!long){box(w,.08,.015,0,.04,.008,white);box(w+.1,.03,.12,0,bot-.01,.03,white)}
const o=new T.Mesh(new T.PlaneGeometry(12,9),out);o.position.set(0,1.4,-3.2);room.add(o)
const rl=w+.5,rod=new T.Mesh(new T.CylinderGeometry(.014,.014,rl,16),iron);rod.rotation.z=Math.PI/2;rod.position.set(0,rodY,.1);rod.castShadow=true;room.add(rod)
for(const s of[-1,1]){const k=new T.Mesh(new T.SphereGeometry(.028,20,14),iron);k.position.set(s*rl/2,rodY,.1);room.add(k);box(.015,.015,.1,s*(rl/2-.05),rodY-.012,.05,iron)}
win.position.set(0,cy,.7);bed(w);cloth();cam()}
function soft(w,h,d,r){const s=new T.Shape(),a=w/2-r,b=d/2-r;s.absarc(a,b,r,0,Math.PI/2);s.absarc(-a,b,r,Math.PI/2,Math.PI);s.absarc(-a,-b,r,Math.PI,Math.PI*1.5);s.absarc(a,-b,r,Math.PI*1.5,Math.PI*2);const e=Math.min(r,h/2)*.8,g=new T.ExtrudeGeometry(s,{depth:h-e*2,bevelEnabled:true,bevelThickness:e,bevelSize:e,bevelOffset:-e,bevelSegments:5,curveSegments:8});g.rotateX(-Math.PI/2);g.translate(0,e,0);return g}
function put(g,m,x,y,z){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;room.add(o)}
const oak=mat('#a97c50',{roughness:.6}),sheet=mat('#f3efe8',{map:weave}),duvet=mat('#c9b8a2',{map:weave})
function bed(w){const x=w/2+1;put(soft(1.1,.24,2.02,.04),oak,x,.06,1.35);put(soft(1.04,.2,1.96,.08),sheet,x,.3,1.35);put(soft(1.12,.13,1.35,.06),duvet,x,.45,1.68);put(soft(.62,.14,.4,.07),sheet,x,.49,.66);put(soft(1.1,.95,.05,.02),oak,x,0,.3)}
// 천 길이 그대로 접는다: 펼친 가로 w가 폭 s 안에 들어가도록 주름 깊이를 정한다
function cloth(){for(const p of panels){room.remove(p);p.geometry.dispose()}panels=[];const [cw,ch]=B[pick].s,w=cw/100,h=ch/100+.03,half=(W/100+.2)/2,closed=Math.min(w*.98,half),open=Math.max(.16,w*.2),s=open+(closed-open)*shut,n=Math.max(4,Math.round(w/.17)),k=2*Math.PI*n/s,amp=Math.min(.085,2/k*Math.sqrt(Math.max(0,w/s-1))+.006)
for(const d of[-1,1]){const nx=n*12,ny=26,g=new T.PlaneGeometry(1,1,nx,ny),a=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<a.count;i++){const u=a.getX(i)+.5,v=.5-a.getY(i);let y=rodY+.03-v*h,z=.1+Math.sin(u*n*2*Math.PI+d)*amp*(1+.12*Math.sin(u*9+v*2))+Math.sin(v*2.2+u*4)*.008*v
if(y<.006){z+=(.006-y)*.9;y=.006+Math.abs(Math.sin(u*40))*.012}a.setXYZ(i,d*(half-u*s),y,z);uv.setXY(i,u*w*9,v*h*9)}g.computeVertexNormals();const m=new T.Mesh(g,fabric);m.castShadow=m.receiveShadow=true;room.add(m);panels.push(m)}
const seen=Math.min(1,closed/half),pass=G.goods[pick].light,L=1-shut*seen*(1-pass);amb.intensity=.17+1.05*L;win.intensity=.1+6*L;fabric.emissiveIntensity=shut*pass*.85;out.color.setScalar(1);R.toneMappingExposure=1}
let yaw=-.22,pit=.05;function cam(){const a=C.aspect,w=W/100+1.5,need=Math.max(w/2/Math.tan(C.fov*Math.PI/360)/a,(rodY+.75)/2/Math.tan(C.fov*Math.PI/360)),y=rodY/2;C.position.set(Math.sin(yaw)*need,y+.15+Math.sin(pit)*need,Math.cos(yaw)*need);C.lookAt(0,y-.03,.1)}
function size(){const r=cv.getBoundingClientRect();R.setPixelRatio(Math.min(2,devicePixelRatio));R.setSize(r.width,r.height,false);C.aspect=r.width/r.height;C.updateProjectionMatrix();cam();go()}
let on=false;function go(){if(!on){on=true;requestAnimationFrame(tick)}}
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches
let last=0;function tick(t){on=false;const dt=Math.min(.05,(t-last)/1000||.016);last=t;if(Math.abs(goal-shut)>.002){shut=calm?goal:shut+Math.sign(goal-shut)*Math.min(Math.abs(goal-shut),dt*1.1);cloth();go()}else if(shut!==goal){shut=goal;cloth();go()}R.render(S,C)}
$('open').onclick=()=>{goal=goal?0:1;used();label();go()}
document.querySelectorAll('.seg button').forEach(b=>b.onclick=()=>{kind=b.dataset.k;document.querySelectorAll('.seg button').forEach(x=>x.setAttribute('aria-pressed',x===b));$('hl').textContent=kind==='long'?'봉에서 바닥까지':'봉에서 커튼 끝까지';W=kind==='long'?180:120;H=kind==='long'?235:175;$('w').value=W;$('h').value=H;used();list(1);build();go()})
for(const i of['w','h']){const e=$(i),lo=+e.min,hi=+e.max;e.oninput=()=>{const v=+e.value;if(v<lo||v>hi)return;if(i==='w')W=v;else H=v;used();list(1);build();go()};e.onchange=()=>{const v=Math.min(hi,Math.max(lo,+e.value||lo));e.value=v;e.oninput()}}
let g=null;cv.onpointerdown=e=>{g=[e.clientX,yaw];cv.setPointerCapture(e.pointerId)};cv.onpointermove=e=>{if(!g)return;yaw=Math.max(-.75,Math.min(.75,g[1]-(e.clientX-g[0])*.006));$('tip').classList.add('off');used();cam();go()};cv.onpointerup=cv.onpointercancel=()=>g=null
list(1);build();label();new ResizeObserver(size).observe(cv);window.fit={R,C,get B(){return B}}
