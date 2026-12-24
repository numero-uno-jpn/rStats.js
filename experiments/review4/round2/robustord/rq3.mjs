import {rng} from './rng.mjs';
const L={};for(const k of ['new','mid','old'])L[k]=await import(`../lib/${k}.mjs`);
console.warn=()=>{};let cnt={},shown=0;const bump=(k,v=1)=>cnt[k]=(cnt[k]??0)+v;const T0=Date.now();
const lim=(lib,f,d,t,level)=>{try{const s=L[lib].rqSummary(L[lib].rq(f,d,{tau:t}),{se:'rank',level});return s.coefficients.map(c=>[c.lower,c.upper]).flat()}catch(e){return e.message}};
const eq=(a,b,tol=1e-5)=>a===b||Math.abs(a-b)<=tol*(1+Math.abs(b));
for(let seed=1;Date.now()-T0<50000;seed++){const R=rng(seed);const n=R.pick([12,20,30]);const tie=R.pick(['y','xy']);
 const x=Array.from({length:n},()=>tie==='y'?Math.round(R.u()*1e4)/1e3:R.int(1,8));const g=Array.from({length:n},()=>R.pick(['a','b']));
 const y=x.map((v,i)=>Math.round(v*.5+(g[i]==='b')*1+R.nrm()*1.5));const f=R.pick(['y ~ x','y ~ g','y ~ x + g']);const t=R.pick([.5,.25,.75]);const level=.9;
 const a=lim('new',f,{x,y,g},t,level),o=lim('old',f,{x,y,g},t,level),m=lim('mid',f,{x,y,g},t,level);
 const pert=[];for(let k=0;k<8;k++){const q=lim('new',f,{x,g,y:y.map(v=>v+1e-8*(R.u()-.5))},t,level);if(Array.isArray(q))pert.push(q)}
 if(typeof a==='string'){bump('new err '+a.slice(0,60));if(typeof o!=='string')bump('  old fine');continue}
 const perm=R.shuf(x.map((_,i)=>i));const ap=lim('new',f,{x:perm.map(i=>x[i]),y:perm.map(i=>y[i]),g:perm.map(i=>g[i])},t,level);
 a.forEach((v,i)=>{const k=tie+' '+f;bump(k+' n');
  if(typeof ap==='string'||!eq(ap[i],v))bump(k+' PERM');
  if(pert.length>=8&&pert.every(q=>eq(q[i],pert[0][i]))){bump(k+' pert agree');if(!eq(v,pert[0][i])){bump(k+' new≠pert');if(typeof o!=='string'){if(eq(o[i],pert[0][i])){bump(k+' new≠pert, old=pert');if(shown++<6)console.log(seed,f,t,'coef/side',i,'new',v,'old',o[i],'mid',m[i],'pert',pert[0][i],JSON.stringify({x,y,g}))}else bump(k+' new≠pert old≠pert')}}}
  if(typeof o!=='string'&&!eq(o[i],v))bump(k+' new≠old');if(typeof o==='string')bump(k+' old err')})}
console.log(Object.entries(cnt).sort().map(e=>e.join(': ')).join('\n'));
