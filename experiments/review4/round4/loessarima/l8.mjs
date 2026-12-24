import {M,rng,exact,st} from "./h.mjs";
for(const p of [2,3])for(const sd of [.003,.01,.03,.1,.3])for(const span of [.3,.75]){const ag={old:[0,0,0],mid:[0,0,0],new:[0,0,0]};let N=0,gm=0;for(let s=1;s<=6;s++){const r=rng(s);const n=60;const X=Array.from({length:n},()=>{const t=r.u()*10;return Array.from({length:p},()=>t+sd*r.z())});const y=X.map(v=>20+v[0]+2*Math.sin(v[0])+.5*r.z());const w=y.map(()=>1);
 const o={span,degree:2,normalize:false,statistics:"none"};const E=X.map(v=>exact(X,y,w,v,o));E.forEach(e=>{N++;gm=Math.max(gm,e.g)});
 for(const f in M){const q=M[f].loess(X,y,o);q.fitted.forEach((v,i)=>{const d=Math.abs(v-E[i].v);if(d>1e-5)ag[f][0]++;ag[f][1]=Math.max(ag[f][1],d);ag[f][2]+=d/360})}}
 console.log(p,"sd",sd,"span",span,"gmax",gm.toFixed(1),st(Object.entries(ag).map(([k,v])=>[k,"n≠",v[0],"max",v[1],"mean",v[2]])))}
