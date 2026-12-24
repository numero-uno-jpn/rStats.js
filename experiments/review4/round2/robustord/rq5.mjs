import {rng} from './rng.mjs';
const L={};for(const k of ['new','mid','old'])L[k]=await import(`../lib/${k}.mjs`);
console.warn=()=>{};let cnt={},shown=0;const bump=(k,v=1)=>cnt[k]=(cnt[k]??0)+v;const T0=Date.now();
const lim=(lib,f,d,t,level)=>{try{const s=L[lib].rqSummary(L[lib].rq(f,d,{tau:t}),{se:'rank',level});return s.coefficients.map(c=>[c.estimate,c.lower,c.upper])}catch(e){return e.message}};
const eq=(a,b,tol=1e-5)=>a===b||Math.abs(a-b)<=tol*(1e-9+Math.abs(b));
for(let seed=1;Date.now()-T0<50000;seed++){const R=rng(seed);const n=R.pick([12,20,30]);
 const [o,s,nm]=R.pick([[2010,1,'yr'],[20000,1,'date'],[1.7e12,864e5,'ms']]);const x=Array.from({length:n},()=>o+s*R.int(0,8));const g=Array.from({length:n},()=>R.pick(['a','b']));
 const y=x.map((v,i)=>Math.round((v-o)/s*.5+(g[i]==='b')*1+R.nrm()*1.5));const f=R.pick(['y ~ x*g','y ~ x + I(x^2)']);const t=R.pick([.5,.25,.75,.4]);const level=.9;
 const a=lim('new',f,{x,y,g},t,level);const perm=R.shuf(x.map((_,i)=>i));const d2={x:perm.map(i=>x[i]),y:perm.map(i=>y[i]),g:perm.map(i=>g[i])};const b=lim('new',f,d2,t,level);
 const k=nm+' '+f;bump(k+' N');if(typeof a==='string'||typeof b==='string'){bump(k+' err '+(typeof a==='string'?a:b));if(shown++<3)console.log('ERR',seed,k,t,a,b,'mid',JSON.stringify(lim('mid',f,{x,y,g},t,level)),JSON.stringify({x,y,g}));continue}
 if(!a.every((r,i)=>eq(r[0],b[i][0],1e-5))){bump(k+' other estimate');continue}
 a.forEach((r,i)=>{if(!r.every((v,j)=>eq(v,b[i][j]))){bump(k+' PERM coef'+i);}});
}
console.log(Object.entries(cnt).sort().map(e=>e.join(': ')).join('\n'));
