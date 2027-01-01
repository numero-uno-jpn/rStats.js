import {writeFileSync as W} from "node:fs";
// seeded random multinom data with collinearity, offsets, separation: truth = best deviance of all versions
const T=process.env.T,seed0=+process.argv[2],SEC=40;
const V=["before","k1e4","new"],L={};for(const k of V)L[k]=await import(`${T}/mn/${k}.mjs`);
const {caseOf}=await import("/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/src/cases.mjs");
let s=seed0*7919;const u=()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},g=()=>Math.sqrt(-2*Math.log(1-u()))*Math.cos(6.283185307*u());
const st={};for(const k of V)st[k]={n:0,err:0,worse:0,worseSep:0,conv:0,nanse:0,ms:0,max:0,bad:0,good:0};const ex=[];const t0=Date.now();let n=0;
const F=["y ~ x1","y ~ x1 + x2","y ~ x1 + x3","y ~ x1 + x3 + g","y ~ x1 + x2 + g","y ~ x1*g","y ~ x1 + g + x1:g + x2","y ~ x1 + I(x1^2)","y ~ x1 + I(x1^2) + I(x1^3)"];
while(Date.now()-t0<SEC*1000){n++;
 const N=15+Math.floor(u()*50),K=2+Math.floor(u()*3),off=[0,0,5,50,1e3,1e5][Math.floor(u()*6)],sc=[1,1,1e-3,1e6][Math.floor(u()*4)],small=[1,1e-2,1e-4,1e-6][Math.floor(u()*4)],eff=u()*2;
 const x1=[],x2=[],x3=[],G=[],y=[];for(let i=0;i<N;i++){const a=g(),b=g(),q=Math.floor(u()*3);x1.push((off+a)*sc);x2.push(+(b).toPrecision(3));x3.push((off+a)*sc+small*sc*b);G.push("ABC"[q]);let m=0,v=-9;for(let k=0;k<K;k++){const w=eff*k*a-eff*b*(k%2)+(q===2?k:0)-Math.log(-Math.log(u()));if(w>v){v=w;m=k}}y.push("PQRS"[m])}
 if(new Set(y).size<2)continue;const d={x1,x2,x3,g:G,y},f=F[Math.floor(u()*F.length)],o=u()<.15?{decay:.01}:{};
 const r={};for(const k of V){const t=performance.now();try{r[k]=L[k].multinom(f,d,o)}catch(e){r[k]=null}const ms=performance.now()-t;st[k].ms+=ms;st[k].max=Math.max(st[k].max,ms)}
 const best=Math.min(...V.map(k=>r[k]?r[k].value:Infinity));
 for(const k of V){const q=st[k];q.n++;if(!r[k]){q.err++;continue}if(r[k].converged)q.conv++;if(r[k].se.flat().some(Number.isNaN)&&!r[k].coefficients.flat().some(Number.isNaN))q.nanse++;
  const sep=r[k].warnings.some(w=>/separated data\)$/.test(w)&&/^fitted/.test(w));
  if(r[k].value>best+1e-5){sep?q.worseSep++:q.worse++;if(ex.length<14&&r[k].value>best+1e-3)ex.push(`${k} ${f} off${off} small${small} ${(2*(r[k].value-best)).toExponential(1)} conv${r[k].converged}`)}
  if(r.before&&r[k].value>r.before.value+1e-5)q.bad++;if(r.before&&r[k].value<r.before.value-1e-5)q.good++}
 if(Math.abs(r.k1e4.value-r.new.value)>1e-5){const x=r.k1e4.model.x.map(e=>e.map(v=>v.toString()));W(`${T}/mn/c${seed0}-${n}.json`,JSON.stringify({x,y:r.k1e4.model.y,K:r.k1e4.levels.length}));console.log(n,f,'before',r.before.deviance,'now',r.k1e4.deviance,'new',r.new.deviance,'|b|',Math.max(...r.k1e4.coefficients.flat().map(v=>Math.abs(v)||0)).toExponential(1))}}
console.log("seed",seed0,n);for(const k of V)console.log(k,JSON.stringify({...st[k],ms:+(st[k].ms/st[k].n).toFixed(2),max:+st[k].max.toFixed(0)}));console.log(ex.join("\n"));
