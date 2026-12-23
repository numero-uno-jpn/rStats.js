import * as N from '../lib/new.mjs';import * as M from '../lib/mid.mjs';import * as O from '../lib/old.mjs';
console.warn=()=>{};
let s=9;const U=()=>{s=(s*1103515245+12345)%2147483648;return s/2147483648};const R=k=>Math.floor(U()*k);const G=()=>Math.sqrt(-2*Math.log(U()+1e-12))*Math.cos(6.283185*U());
const T=(f)=>{try{return f()}catch(e){return 'E:'+e.message.slice(0,90)}};
const c={},ex={};
for(let r=0;r<1500;r++){const n1=2+R(14),n0=2+R(14),k=2+R(6);const resp=[...Array(n1).fill(1),...Array(n0).fill(0)];const x=resp.map(v=>r%3?R(k)+(v&&U()<.5?1:0):G()+v);
 const res=[N,M,O].map(L=>T(()=>{const roc=L.roc(resp,x,{direction:'<',levels:[0,1]});const sm=T(()=>{const q=L.smoothRoc(roc,{method:'binormal'});return [q.auc?.auc??q.auc]});const v=T(()=>L.varRoc(roc,{method:'obuchowski'})),dl=T(()=>L.varRoc(roc,{method:'delong'}));return [sm,v,dl]}));
 const J=res.map(v=>JSON.stringify(v));if(J[0]!==J[2]||J[0]!==J[1]){
  // number of distinct inner points
  const th=[...new Set(x)].sort((a,b)=>a-b);const pts=new Map();for(const t of [-Infinity,...th]){const se=x.filter((v,i)=>resp[i]&&v>t).length,sp=x.filter((v,i)=>!resp[i]&&v<=t).length;if(se>0&&se<n1&&sp>0&&sp<n0)pts.set(se+','+sp,[se,sp])}
  const P=[...pts.values()],a=new Set(P.map(p=>p[0])).size,b=new Set(P.map(p=>p[1])).size;
  const k2=`inner ${Math.min(P.length,3)} se ${Math.min(a,3)} sp ${Math.min(b,3)} N:${typeof res[0][0]}/${typeof res[0][1]} M:${typeof res[1][0]}/${typeof res[1][1]} O:${typeof res[2][0]}/${typeof res[2][1]}`;c[k2]=(c[k2]??0)+1;ex[k2]??=[J,x.join(),n1,n0]}
 else c['same '+(typeof res[0][0])+(typeof res[0][1])]=(c['same '+(typeof res[0][0])+(typeof res[0][1])]??0)+1}
console.log(c);for(const [k,v] of Object.entries(ex))console.log(k,v.join(' ; ').slice(0,700));
