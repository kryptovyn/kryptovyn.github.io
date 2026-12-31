// 소리: 2D 미스틱 드랍의 실제 음원(효과음 Kenney CC0, 음악 3곡). a/s_*.mp3 · a/m_*.mp3, 크기 값은 2D sfx.gd와 같은 표
import {get} from './art.js'
const Z={beat:[0,'impactPunch_heavy_000'],shoot:[-2.8,'pluck_001 pluck_002'],hit:[-4,'impactGeneric_light_000 impactGeneric_light_001 impactGeneric_light_002'],kill:[-5.8,'impactPunch_medium_000 impactPunch_medium_001 impactPunch_medium_002'],pickup:[-1,'glass_002 glass_003'],whip:[-5.9,'knifeSlice knifeSlice2'],frost:[-3.9,'impactGlass_light_000 impactGlass_light_001 impactGlass_light_002'],zap:[-6.4,'scratch_001 scratch_002'],laser:[-5.1,'minimize_002'],coin:[8.2,'handleCoins2'],chest:[-5.6,'metalLatch'],drop:[-4,'drop_002 drop_003 drop_004'],rare:[-4,'jingles_STEEL13'],hurt:[-6.1,'impactPunch_heavy_000 impactPunch_heavy_001 impactPunch_heavy_002'],nova:[-3.9,'impactMining_000 impactMining_001'],lvl:[-.2,'jingles_NES03'],bell:[-3.8,'impactBell_heavy_001'],click:[-10,'click_002'],epic:[-4,'maximize_006'],legend:[-3,'jingles_HIT00']}
let A,M,B,on_=0,ext=false,hid=false;const bufs={},last={},lf={},R=()=>.92+Math.random()*.16
const dec=async n=>{const b=await get(n+'.mp3');return new Promise((r,j)=>A.decodeAudioData(b,r,j))}
const run=()=>{if(A)hid||ext?A.suspend():A.resume()}
export const snd={on:true,mus:true,sv:.5,mv:.5,
start(){if(A){if(!hid&&!ext&&A.state!=='running')A.resume();return}A=new(window.AudioContext||webkitAudioContext);const c=A.createDynamicsCompressor();c.threshold.value=-10;c.ratio.value=8;c.connect(A.destination);M=A.createGain();M.connect(c);B=A.createGain();B.connect(c);this.set();run();for(const k in Z)bufs[k]=[];for(const k in Z)Z[k][1].split(' ').forEach((n,i)=>dec('s_'+n).then(b=>bufs[k][i]=b).catch(()=>{}));setInterval(tune,250);tune()},
set(){if(!A)return;M.gain.setTargetAtTime(this.on?1.6*this.sv:0,A.currentTime,.03);B.gain.setTargetAtTime(this.mus?.84*this.mv:0,A.currentTime,.1)},
hush(v){hid=v;run()},
// 포털이 소리를 끄라고 할 때 · 광고가 떠 있을 때
mute(v){ext=v;run()}}
const p=(k,db=0,ms=40,rate=1,t=0,ex=0)=>{const n=performance.now();if(!A||A.state!=='running'||n-(last[k]||0)<ms||on_>14||snd.quiet)return;const l=bufs[k];if(!l?.length)return;last[k]=n;let i=Math.random()*l.length|0;if(l.length>1&&i===lf[k])i=(i+1)%l.length;lf[k]=i;if(!l[i])return;const s=A.createBufferSource(),g=A.createGain();s.buffer=l[i];s.playbackRate.value=ex?rate:rate*R();g.gain.value=10**((db+3+Z[k][0]-on_*.6)/20);s.connect(g).connect(M);on_++;s.onended=()=>{on_--;g.disconnect()};s.start(A.currentTime+t)}
// 연속 획득: 세 개마다 한 음씩 올라감(5음 음계)
const ST=[0,2,4,7,9,12,14,16,19,21,24],up=k=>2**(ST[Math.min(k/3|0,10)]/12)
export const fx={hit(){p('hit',-10,45)},die(){p('kill',-6,50)},gem(k){p('pickup',-10,55,.9*up(k),0,1)},coin(k=0){p('coin',-6,60,up(k)**.5,0,1)},beat(){p('beat',-6,0,.5,0,1);p('beat',-10,0,.44,.2,1)},
shot(e){e==='fire'?p('nova',-14,90,1.25):e==='ice'?p('frost',-10,80):e==='lightning'?p('zap',-6,80):e==='poison'?p('shoot',-10,80,.75):p('whip',-9,80)},
boom(k=1){p('nova',-7+3*k,70,.75)},dash(){p('whip',-3,60,.8)},hurt(){p('hurt',-4,250)},lvl(){p('lvl',-4)},pick(){p('chest',-2)},ui(){p('click',4,30)},
drop(r){r>3?(p('rare',2),p('legend',-2,40,1,.12)):r>2?p('rare'):r>1?p('epic',-2):p('drop',-4)},boss(){p('bell',0,40,.6);p('nova',-2,40,.6,.05)},win(){p('lvl',0,40);p('legend',0,40,1,.5)},lose(){p('bell',-2,40,.8)}}
export const music={k:0}
const T=['m_lobby','m_battle','m_boss'],song=[];let cur=-1,node=null
function tune(){const k=music.k;if(k===cur||A.state!=='running')return;cur=k;(song[k]??=dec(T[k])).then(b=>{if(cur!==k)return;const s=A.createBufferSource(),g=A.createGain(),t=A.currentTime;s.buffer=b;s.loop=true;s.loopStart=.05;s.loopEnd=b.duration-.05;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1,t+.8);if(node){const o=node;o.g.gain.cancelScheduledValues(t);o.g.gain.setValueAtTime(o.g.gain.value,t);o.g.gain.linearRampToValueAtTime(0,t+.8);o.s.stop(t+.9)}s.connect(g).connect(B);s.start(t,.05);node={s,g}}).catch(()=>{song[k]=undefined})}
// 검사용: ms 동안 가장 큰 순간의 RMS(dB) [효과음, 배경음]
export const level=async ms=>{if(!A)return null;const o=[M,B].map(n=>{const a=A.createAnalyser();a.fftSize=2048;n.connect(a);return[n,a,-120]}),d=new Float32Array(2048),e=performance.now()+ms;while(performance.now()<e){for(const x of o){x[1].getFloatTimeDomainData(d);x[2]=Math.max(x[2],20*Math.log10(Math.sqrt(d.reduce((s,v)=>s+v*v,0)/2048)+1e-6))}await new Promise(r=>setTimeout(r,15))}o.forEach(x=>x[0].disconnect(x[1]));return o.map(x=>Math.round(x[2]*10)/10)}
