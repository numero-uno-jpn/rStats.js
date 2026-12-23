import {rng} from './h.mjs';
function scaled(seed,n=200){const r=rng(seed),y=[],x=[],z=[],o=[];for(let i=0;i<n;i++){const a=r()*4-2,b=r()*10,u=r();const e=.8*a+Math.exp(.05*(b-5))*Math.log(u/(1-u));y.push(e<-1?"1":e<.5?"2":e<2?"3":"4");x.push(a);z.push(b);o.push(r()-.5)}return{y,x,z,o}}
for(const lib of process.argv.slice(2)){const L=await import(`./${lib}.mjs`);L.setWarningHandler(()=>{});
for(const c of [0,100,2000])for(const l of [1,10,100,1000,5000,10000,13873.5,20000,50000]){let s='';let ok=0;for(let sd=1;sd<=12;sd++){const d=scaled(sd);let m;try{m=L.clm('y ~ 1 + offset(oo)',{...d,z:d.z.map(v=>v+c),oo:d.o.map((v,i)=>v+l*d.x[i])},{scale:'~ z'});s+=' '+m.convergence.code+':'+m.logLik.toFixed(1);if(m.convergence.code===0)ok++}catch(e){s+=' E'}}console.log(lib,c,l,ok,s)}}
