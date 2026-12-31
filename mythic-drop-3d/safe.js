// 저장 안전망: 깨진 글을 읽어도 멈추지 않게 풀고, 사용자에게 알릴 것은 note(이름)으로 한 번씩만 띄운다
const seen={},wait=[];let show=null
export const note=k=>{if(seen[k])return;seen[k]=1;show?show(k):wait.push(k)}
export const onNote=f=>{show=f;wait.splice(0).forEach(k=>f(k))}
export const isObj=v=>!!v&&typeof v==='object'&&!Array.isArray(v)
// 못 읽거나 묶음(객체)이 아니면 null
export const obj=t=>{try{const v=JSON.parse(t||'null');return isObj(v)?v:null}catch{return null}}
export const num=(v,d=0)=>typeof v==='number'&&Number.isFinite(v)?v:d
const kind=v=>Array.isArray(v)?'a':v===null?'n':typeof v
// 기본값 d 위에 저장값 v 를 덮음. 꼴이 다르거나 NaN 인 칸은 기본값, 기본값에 없는 칸은 그대로 둠. deep 칸은 안쪽도 같은 방법으로
export function merge(d,v,deep=[]){const o={...d,...(isObj(v)?v:{})};for(const k in d){if(kind(o[k])!==kind(d[k])||typeof o[k]==='number'&&!Number.isFinite(o[k]))o[k]=d[k];else if(deep.includes(k))o[k]=merge(d[k],o[k])}return o}
