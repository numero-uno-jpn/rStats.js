// The tester's lmer data, all with (x1 | id) (mode slope) or (1 | id) (int): the fit against 24 further starts on the
// standardised covariate, by the independent criterion
import {problem} from './crit.mjs';
import {makeCase} from '../../../../../../../rstats-fuzz/src/cases.mjs';
const [lib,mode,a,b,every='1']=process.argv.slice(2);const R=await import(lib);
let bad=0,err=0,n=0,t=0;const list=[];
for(let s=+a;s<=+b;s++){const c=makeCase('lmer',s),d0=c.frames.d;if(!d0.x1)continue;const cov=['x1','x2','g'].filter(k=>d0[k]);
 const ok=d0.y.map((v,i)=>v!==null&&cov.every(k=>d0[k][i]!==null)&&(!d0.w||d0.w[i]>0));const d={};for(const k of ['y','id',...cov])d[k]=d0[k].filter((_,i)=>ok[i]);
 const reml=s%2===0;const N=d.y.length,mx=d.x1.reduce((q,v)=>q+v,0)/N,sx=Math.sqrt(d.x1.reduce((q,v)=>q+(v-mx)**2,0)/N);if(!(sx>0))continue;
 d.z=d.x1.map(v=>(v-mx)/sx);const gl=d.g?[...new Set(d.g)].sort().slice(1):[];const X=d.y.map((_,i)=>[1,d.z[i],...(d.x2?[d.x2[i]-d.x2[0]]:[]),...gl.map(l=>+(d.g[i]===l))]);
 const slope=mode==='slope';const crit=problem(X,d.y,d.id,d.z.map(v=>slope?[1,v]:[1]));const f=v=>`y ~ ${[v,...cov.slice(1)].join(' + ')} + (${slope?v:'1'} | id)`;
 let fit;const t0=performance.now();try{fit=R.lmer(f('x1'),d,{REML:reml})}catch(e){err++;list.push([s,'ERR '+e.message.slice(0,70)]);continue}finally{t+=performance.now()-t0}n++;
 const at=th=>slope?crit(tri(...th,mx,sx),reml):crit(th,reml);const own=at(fit.theta);let best=Infinity,ba;
 const starts=slope?[]:[.01,.1,.3,1,3,10,30].map(v=>[v]);if(slope)for(const p of [.05,1,8])for(const q of [.05,1,8,60])for(const c of [0,.99,-.99])if(!(c&&(p<1||q<1)))starts.push([p,q*c,q*Math.sqrt(1-c*c)]);
 for(const st of starts){let g;try{g=R.lmer(f('z'),d,{REML:reml,start:st})}catch{continue}if(g.theta.some(v=>Math.abs(v)>300))continue;const v=crit(g.theta,reml);if(v<best){best=v;ba=g.theta}}
 if(own>best+1e-4){bad++;list.unshift([s,c.quirks.join('/'),own.toFixed(4),best.toFixed(4),fit.theta.map(v=>+v.toPrecision(3)).join(),ba.map(v=>+v.toPrecision(3)).join(),'n='+N])}}
function tri(a,b,d,m,s){const p=a+b*m,q=d*m,u=b*s,w=d*s,r=Math.hypot(p,q);if(r===0)return [0,0,Math.hypot(u,w)];return [r,(p*u+q*w)/r,Math.abs(p*w-q*u)/r]}
console.log(lib.split('/').pop(),mode,{n,bad,err,ms:Math.round(t)});for(const l of list.slice(0,+(process.env.L??20)))console.log(...l);
