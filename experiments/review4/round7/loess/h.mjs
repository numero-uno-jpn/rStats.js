import {old,nw,seed,u,z,gens} from "./lib.mjs";
gens.jit=n=>Array.from({length:n},(_,i)=>[0,1,2,5,10][i%5]+1e-3*u());gens.ln2=n=>Array.from({length:n},()=>Math.exp(2*z()));gens.dec=n=>Array.from({length:n},()=>Math.round(20*u())*.1+20);
seed(+process.argv[2]||11);const t0=Date.now();const bad={},c={};let N=0;let inf=[0,0,0];const infEx=[];
const T={id2:[v=>v+2000],o45:[v=>v+45000],m:[v=>-v],k6:[v=>v*1e6],km6:[v=>v*1e-6],a:[v=>v*1.8+32],c37:[v=>v/3.7],
 y:[v=>v,y=>1e6*y-3e7],y2:[v=>v,y=>-1e-6*y],wt:[v=>v,y=>y,w=>w*1e-6],w2:[v=>v,y=>y,w=>w*1234.5],ord:null};
while(Date.now()-t0<50000)for(const g in gens)for(const n of [8,15,30,60]){const span=[.2,.3,.5,.667,.75,1,1.5][Math.floor(7*u())],degree=Math.floor(3*u()),family=u()<.6?"gaussian":"symmetric";
const x=gens[g](n);if(new Set(x).size<2)continue;const y=x.map(v=>50+Math.sin(v)+z()),w=x.map(()=>.2+3*u()),useW=u()<.5;const o={span,degree,family};
let f;try{f=nw.loess(x,y,useW?{...o,weights:w}:o)}catch{continue}N++;
if(!useW){const a=old.loess(x,y,o);if(!Number.isFinite(f.s)!==!Number.isFinite(a.s)){inf[0]++;infEx.push([g,n,span,degree,family[0],a.s,f.s,a.oneDelta,f.oneDelta].join(" "))}}
const lo=Math.min(...x),hi=Math.max(...x),nd=[.03,.21,.5,.77,.96].map(t=>lo+t*(hi-lo));const p=nw.predictLoess(f,nd,{se:true});const Lab=JSON.stringify;
for(const k in T){let x2=x,y2=y,w2=w,nd2=nd,P=x.map((_,i)=>i),ty=v=>v;if(k==="ord"){P=P.map(i=>[u(),i]).sort((a,b)=>a[0]-b[0]).map(e=>e[1]);x2=P.map(i=>x[i]);y2=P.map(i=>y[i]);w2=P.map(i=>w[i])}else{const [tx,t2,tw]=T[k];x2=x.map(tx);nd2=nd.map(tx);if(t2){y2=y.map(t2);ty=t2}if(tw)w2=w.map(tw)}
const h=nw.loess(x2,y2,useW?{...o,weights:w2}:o);const q=nw.predictLoess(h,nd2,{se:true});c[k]=(c[k]??0)+1;const R=Math.abs(ty(1)-ty(0))*(Math.max(...y)-Math.min(...y));
const e=[];if(h.surface!==f.surface)e.push("surface");if(h.warnings.join()!==f.warnings.join())e.push("warn");
const D=Math.max(...P.map((i,j)=>{const a=ty(f.fitted[i]),b=h.fitted[j];return a!==a&&b!==b?0:Math.abs(a-b)/R}));if(!(D<1e-6))e.push("fit");
const Dp=Math.max(...nd.map((_,j)=>{const a=ty(p.fit[j]),b=q.fit[j];return a!==a&&b!==b?0:Math.abs(a-b)/R}));if(!(Dp<1e-6))e.push("pred");
if(!(Math.abs(h.oneDelta-f.oneDelta)<1e-6*(1+f.oneDelta))||!(Math.abs(h.enp-f.enp)<1e-6*f.enp))e.push("stat");
for(const s of e)(bad[k+" "+s]??=[]).push([g,n,span,degree,family[0],useW?"w":"",f.surface,h.surface,D.toExponential(1),Dp.toExponential(1),x.length<9?Lab([x,y]):""].join(" "))}
}
console.log(N,c.ord);for(const k in bad)console.log(k,bad[k].length,bad[k].slice(0,4));console.log(inf[0],infEx.slice(0,12))
