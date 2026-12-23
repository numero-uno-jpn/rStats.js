import * as N from "./new.mjs"; import * as O from "./released.mjs";
for(const L of [N,O]) L.setWarningHandler?.(()=>{});
let seed=11; const u=()=>{seed=(seed*48271)%2147483647; return seed/2147483647}; const nr=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(2*Math.PI*u());
const run=(f)=>{try{return f()}catch(e){return {err:e.message}}};
const fams=[["Gamma","inverse"],["Gamma","identity"],["poisson","identity"],["inverse.gaussian","1/mu^2"],["inverse.gaussian","log"],["poisson","sqrt"],["binomial","log"],["binomial","identity"]];
const inv={inverse:e=>1/e,identity:e=>e,"1/mu^2":e=>1/Math.sqrt(e),log:Math.exp,sqrt:e=>e*e};
const dv={Gamma:(y,m)=>2*(-Math.log(y/m)+(y-m)/m),poisson:(y,m)=>2*((y?y*Math.log(y/m):0)-(y-m)),"inverse.gaussian":(y,m)=>(y-m)**2/(y*m*m),binomial:(y,m)=>-2*(y?Math.log(m):Math.log(1-m))};
for(const [family,link] of fams){const t={rescued:0,interior:0,intBad:0,boundary:0,bdBad:0,unconv:0,worst:0,worstInt:0};
for(let k=0;k<400;k++){const n=5+Math.floor(u()*15); const xx=Array.from({length:n},()=>Math.round(20*nr())/10);
 const y=xx.map(x=>family==="binomial"?(u()<.5?1:0):family==="poisson"?Math.floor(-Math.log(u())*3*Math.exp(x/2)):Math.max(1e-4,+(Math.exp(1.5*nr())).toPrecision(2)));
 const d={x:xx,y},o={family,link}; const b=run(()=>O.glm("y ~ x",d,o)); if(!b.err) continue; const a=run(()=>N.glm("y ~ x",d,o)); if(a.err) continue; t.rescued++;
 const val=c=>{let s=0;for(let i=0;i<n;i++){const e=c[0]+c[1]*xx[i]; if(link!=="log"&&e<=0) return Infinity; const m=inv[link](e); if(family==="binomial"&&m>=1) return Infinity; s+=dv[family](y[i],m)} return s};
 let best=Infinity;
 for(let r=0;r<3;r++){let c=r?[N.mean?1+u():1,0]:[...a.coefficients],v=val(c); if(r&&!isFinite(v)){c=[link==="log"?-1:.5,0];v=val(c)} for(let j=0;j<30000;j++){const h=10*Math.pow(10,-8*(j%500)/500);const e=[c[0]+(u()-.5)*h,c[1]+(u()-.5)*h];const w=val(e);if(w<v){v=w;c=e}} best=Math.min(best,v)}
 const gap=(a.deviance-best)/(1+best); const bad=gap>1e-4;
 if(!a.converged) t.unconv++; else if(a.boundary){t.boundary++; if(bad)t.bdBad++; t.worst=Math.max(t.worst,gap)} else {t.interior++; if(bad)t.intBad++; t.worstInt=Math.max(t.worstInt,gap)}
}console.log(family,link,JSON.stringify(t))}
