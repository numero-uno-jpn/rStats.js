import {M,rng,exact,st} from "./h.mjs";
// ordinary 1-predictor data, new vs old, fitted/predicted/se/trace
const kinds={
 uneven:(n,r)=>Array.from({length:n},()=>r.u()*10), lognormal:(n,r)=>Array.from({length:n},()=>Math.exp(1.2*r.z())),
 ties:(n,r)=>Array.from({length:n},()=>Math.round(r.u()*8)), integers:(n,r)=>Array.from({length:n},(_,i)=>i+1), grid:(n,r)=>Array.from({length:n},(_,i)=>0.1*(i%Math.ceil(n/3))),
 cluster:(n,r)=>Array.from({length:n},(_,i)=>(i%3)*[5,20,60,200][Math.floor(r.u()*0)+(n%4)]+r.u()), doses:(n,r)=>Array.from({length:n},(_,i)=>[0,1,2,5,10,20,50,100,200][i%9]),
 years:(n,r)=>Array.from({length:n},(_,i)=>1990+Math.floor(r.u()*30)), };
const res={};
for(const [k,g] of Object.entries(kinds))for(let s=1;s<=60;s++){const r=rng(s*31+k.length*7);const n=[10,15,20,30,50,80,120][s%7];const x=g(n,r);const y=x.map(v=>20+3*Math.sin(v)+r.z());
 const o={span:[.2,.3,.5,.75,1,1.5][Math.floor(r.u()*6)],degree:Math.floor(r.u()*3),surface:r.u()<.5?"interpolate":"direct",family:r.u()<.3?"symmetric":"gaussian"};if(r.u()<.3)o.weights=x.map(()=>.2+r.u()*3);
 const out={};for(const f of ["old","mid","new"])try{const q=M[f].loess(x,y,o);const lo=Math.min(...x),hi=Math.max(...x);const nd=Array.from({length:21},(_,i)=>i==20?hi:lo+(hi-lo)*i/20);const p=M[f].predictLoess(q,nd,{se:true});out[f]=[...q.fitted,...p.fit,...p.se.map(v=>v),q.traceHat,q.enp,q.s];out[f].q=q;out[f].p=p}catch(e){out[f]="E "+e.message}
 const R=res[k]??={same:0,diff:0,ex:[]};
 const a=out.old,b=out.new;let dm=0;if(typeof a==="string"||typeof b==="string"){dm=a===b?0:99}else for(let i=0;i<a.length;i++){const D=(Number.isNaN(a[i])&&Number.isNaN(b[i]))?0:Math.abs(a[i]-b[i]);if(!(D<=dm))dm=D}
 if(dm<1e-6)R.same++;else{R.diff++;const fi=typeof b==="string"||typeof a==="string"?[a,b].map(z=>typeof z==="string"?z:"ok"):(()=>{let w=0,wi=0;b.forEach((v,i)=>{const D=Math.abs(v-a[i]);if(!(D<=w)&&!(isNaN(v)&&isNaN(a[i]))){w=D;wi=i}});return [wi<n?"fit@"+x[wi].toFixed(3):wi<n+21?"pred"+(wi-n):wi<n+42?"se"+(wi-n-21):"stat"+(wi-n-42),a[wi],out.mid[wi],b[wi]]})();R.ex.push([s,n,o.span,o.degree,o.surface.slice(0,3),o.family.slice(0,3),!!o.weights,...fi])}}
for(const k in res){console.log(k,res[k].same,res[k].diff);for(const e of res[k].ex.slice(0,14))console.log("   ",st(e))}
