import {old,mid,nw,seed,u,z,gens} from "./lib.mjs";
seed(+process.argv[2]||21);const t0=Date.now();const bad={};let N=0;const names=["uniform","normal","int5","age","lognorm5","seq","dose"];
const cmp=(a,b)=>Math.max(...a.map((v,i)=>v!==v&&b[i]!==b[i]||v===b[i]?0:Math.abs(v-b[i])/(1e-9+Math.abs(b[i]))));
const TM=[0,0];
while(Date.now()-t0<50000)for(const n of [10,20,40,80,300]){if(n===300&&u()<.8)continue;const p=2+Math.floor(3*u()),g=Array.from({length:p},()=>gens[names[Math.floor(7*u())]](n));const x=Array.from({length:n},(_,i)=>g.map(c=>c[i])),y=x.map(r=>50+Math.sin(r[0])+r[1]+z());
const o={span:[.3,.5,.75,1,1.5][Math.floor(5*u())],degree:Math.floor(3*u()),family:u()<.6?"gaussian":"symmetric"};if(u()<.4)o.weights=x.map(()=>.2+u());if(o.weights&&u()<.3)o.weights[1]=0;if(u()<.2)o.parametric=[1];if(o.degree===2&&u()<.2)o.dropSquare=[1];if(u()<.2)o.normalize=false;
let a,b,ea,eb;let t=performance.now();try{a=mid.loess(x,y,o)}catch(e){ea=e.message}TM[0]+=performance.now()-t;t=performance.now();try{b=nw.loess(x,y,o)}catch(e){eb=e.message}TM[1]+=performance.now()-t;N++;if(ea!==eb){(bad.err??=[]).push([ea,eb]);continue}if(ea)continue;
const nd=[0,1,2].map(i=>x[i].map((v,j)=>(v+x[i+3][j])/2)).concat([x[0].map(v=>v*1.5+1)]);const pa=mid.predictLoess(a,nd,{se:true}),pb=nw.predictLoess(b,nd,{se:true});
const I=[n,p,JSON.stringify({...o,weights:o.weights?1:0})].join(" ");
const q={fit:cmp(a.fitted,b.fitted),d:cmp([a.oneDelta,a.twoDelta,a.traceHat,a.enp],[b.oneDelta,b.twoDelta,b.traceHat,b.enp]),s:cmp([a.s],[b.s]),pf:cmp(pa.fit,pb.fit),se:cmp(pa.se,pb.se),w:a.warnings.join()===b.warnings.join()?0:1};
for(const k in q)if(!(q[k]<1e-6))(bad[k]??=[]).push(I+" "+q[k]+(k==="s"||k==="d"?` ${a.s} ${b.s} ${a.oneDelta} ${b.oneDelta} enp ${a.enp} ${b.enp}`:""));
}
console.log(N,TM);for(const k in bad)console.log(k,bad[k].length,bad[k].slice(0,6));
