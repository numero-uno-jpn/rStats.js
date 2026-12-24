import {L,run,rng,norm,J,S,strip} from "./h.mjs";
// z of AB at scale s with midranks; n1,n2; tie-corrected variance -> only the sign needed: AB - mean
function ab(x,y,s){const a=x.map(v=>v/s);const all=[...a,...y];const N=all.length;const sorted=[...all].sort((p,q)=>p-q);
 const mid=v=>{let lo=0,eq=0;for(const w of all){if(w<v-1e-12*Math.abs(v))lo++;else if(Math.abs(w-v)<=1e-12*Math.abs(v))eq++}return lo+(eq+1)/2};
 const sc=v=>{let lo=0,eq=0;for(const w of all){if(w<v-1e-12*Math.abs(v))lo++;else if(Math.abs(w-v)<=1e-12*Math.abs(v))eq++}let t=0;for(let k=lo+1;k<=lo+eq;k++)t+=Math.min(k,N-k+1);return t/eq};
 // R: rank then pmin(rank, N-rank+1)
 const sr=v=>{const r=mid(v);return Math.min(r,N-r+1)};
 const AB=a.reduce((t,v)=>t+sr(v),0);const mean=N%2===0?x.length*(N+2)/4:x.length*(N+1)**2/(4*N);return AB-mean}
export function profile(x,y){const rs=[];for(const a of x)for(const b of y)if(a/b>0)rs.push(a/b);rs.sort((p,q)=>p-q);const out=[];for(let i=0;i+1<rs.length;i++)if(rs[i+1]-rs[i]>1e-12*rs[i]){const s=(rs[i]+rs[i+1])/2;out.push([rs[i],rs[i+1],ab(x,y,s)])}return out}
const X=[11947,12509,9640,9963,10683,9647,11144,14133,9583,12985,12117],Y=[10464,9951,11924,7260,13437,15951,18764,5791,15178,15944,8045];
const show=(x,y)=>{for(const v of ["new","mid","old"])console.log(v,S(run(()=>{const q=L[v].ansariTest(x,y,{exact:false,confInt:true});return [q.estimate,q.confInt,q.warnings]}),300));const p=profile(x,y);console.log("range",p[0][0],p.at(-1)[1],"ends AB-mean",ab(x,y,p[0][0]),ab(x,y,p.at(-1)[1]));const cr=[];for(let i=1;i<p.length;i++)if(Math.sign(p[i][2])!==Math.sign(p[i-1][2]))cr.push([+p[i][0].toFixed(4),Math.sign(p[i-1][2]),Math.sign(p[i][2])]);console.log("first",p.slice(0,3).map(q=>q[2]),"last",p.slice(-3).map(q=>q[2]),"sign changes",J(cr))};
if(process.argv[1].endsWith("b3.mjs")){show(Y,X);show(X,Y);
show([10860,15062,10015,11474,9813,8909,12113],[13329,12787,10513,13236,13311,12167,15717]);show([13329,12787,10513,13236,13311,12167,15717],[10860,15062,10015,11474,9813,8909,12113]);}
