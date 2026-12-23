// lmer with one scalar theta (or a slope: arg 'slope') against the global minimum of the independent criterion
import {problem,sets} from './crit.mjs';
const [lib,mode,kind,a,b]=process.argv.slice(2);const R=await import(lib);
if(!R.lmer)throw Error("no lmer");let bad=0,err=0,n=0,t=0;const list=[];
for(let s=+a;s<=+b;s++){const {d,p2}=sets(kind,s);const reml=s%3!==0;
 const X=d.y.map((_,i)=>[1,d.x[i],...(p2?[d.x2[i]]:[])]);const mx=d.x.reduce((q,v)=>q+v,0)/d.x.length,sx=Math.sqrt(d.x.reduce((q,v)=>q+(v-mx)**2,0)/d.x.length)||1;
 const slope=mode==='slope';const crit=problem(X,d.y,d.id,d.x.map(v=>slope?[1,(v-mx)/sx]:[1]));
 const f=`y ~ x${p2?' + x2':''} + (${slope?'x':'1'} | id)`;let fit;const t0=performance.now();try{fit=R.lmer(f,d,{REML:reml})}catch(e){err++;list.push([s,'ERR '+e.message.slice(0,60)]);continue}finally{t+=performance.now()-t0}n++;
 let own=-2*fit.logLik;let best=Infinity,at;
 if(!slope){for(let e=-12;e<=12;e+=.1){const v=crit([2**e],reml);if(v<best){best=v;at=[2**e]}}const z=crit([0],reml);if(z<best){best=z;at=[0]}
  let h=.1;for(let i=0;i<40&&at[0]>0;i++){for(const q of [-h,h]){const c=[at[0]*2**q],v=crit(c,reml);if(v<best){best=v;at=c}}h*=.7}
  const th=fit.theta[0];own=crit([th],reml);}
 else{const [t0a,t1,t2]=fit.theta;own=crit([t0a+t1*mx,t1*sx,t2*sx].length?tri(t0a,t1,t2,mx,sx):0,reml);
  // many starts of a pattern search in (log a, b, log d)
  const g=[];for(const p of [-6,-2,0,1.5,3,5])for(const q of [-6,-2,0,1.5,3,5])for(const c of [-.99,-.5,0,.5,.99]){const S=2**q;g.push([2**p,S*c,S*Math.sqrt(1-c*c)])}
  const v=g.map(x=>[crit(x,reml),x]).sort((x,y)=>x[0]-y[0]);const picks=[...v.slice(0,6)];for(let i=6;i<v.length;i+=30)picks.push(v[i]);
  for(let [f0,x] of picks){let h=.5;while(h>1e-5){let ok=false;for(let j=0;j<3;j++)for(const q of [-h,h]){const c=x.slice();c[j]=j===1?c[j]+q*(Math.abs(c[1])+Math.abs(c[2])+.01):Math.abs(c[j])<1e-4?q*.1:c[j]*2**q;if(j===2&&h>.1&&Math.abs(c[2])<1e-2)c[2]=0;const w=crit(c,reml);if(w<f0-1e-12){f0=w;x=c;ok=true}}if(!ok)h*=.5}if(f0<best){best=f0;at=x}}}
 if(own>best+1e-4){bad++;list.push([s,own.toFixed(4),best.toFixed(4),fit.theta.map(v=>+v.toFixed(3)).join(),at.map(v=>+v.toFixed(3)).join(),'n='+d.y.length])}}
function tri(a,b,d,m,s){// T' of (1,x) to (1,(x-m)/s): rows (a+b m, d m; b s, d s) -> lower triangle
 const p=a+b*m,q=d*m,u=b*s,w=d*s,r=Math.hypot(p,q);if(r===0)return [0,0,Math.hypot(u,w)];return [r,(p*u+q*w)/r,Math.abs(p*w-q*u)/r]}
console.log(lib.split('/').pop(),mode,kind,{n,bad,err,ms:Math.round(t)});for(const l of list.slice(0,+(process.env.L??12)))console.log(...l);
