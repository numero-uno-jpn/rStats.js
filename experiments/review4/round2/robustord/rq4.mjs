import {rng} from './rng.mjs';
const L={};for(const k of ['new','mid','old'])L[k]=await import(`../lib/${k}.mjs`);
console.warn=()=>{};let cnt={},shown=0;const bump=(k,v=1)=>cnt[k]=(cnt[k]??0)+v;const T0=Date.now();
const lim=(lib,f,d,t,level)=>{try{const s=L[lib].rqSummary(L[lib].rq(f,d,{tau:t}),{se:'rank',level});return s.coefficients.map(c=>[c.estimate,c.lower,c.upper])}catch(e){return e.message}};
const eq=(a,b,tol=1e-7)=>a===b||Math.abs(a-b)<=tol*(1+Math.abs(b));
for(let seed=1;Date.now()-T0<45000;seed++){const R=rng(seed);const n=R.pick([12,20,30,41]);const tie=R.pick(['y','xy','none']);
 const o=R.pick([0,2010]);const x=Array.from({length:n},()=>o+(tie!=='xy'?Math.round(R.u()*1e4)/1e3:R.int(1,8)));const g=Array.from({length:n},()=>R.pick(['a','b']));
 const y=x.map((v,i)=>{const e=(v-o)*.5+(g[i]==='b')*1+R.nrm()*1.5;return tie==='none'?e:Math.round(e)});const f=R.pick(['y ~ x','y ~ g','y ~ x + g','y ~ x + I(x^2)']);const t=R.pick([.5,.25,.75,.4]);const level=.9;
 const a=lim('new',f,{x,y,g},t,level);const perm=R.shuf(x.map((_,i)=>i));const d2={x:perm.map(i=>x[i]),y:perm.map(i=>y[i]),g:perm.map(i=>g[i])};const b=lim('new',f,d2,t,level);
 const k=tie+' '+f+' '+o;if(typeof a==='string'||typeof b==='string'){if(typeof a!==typeof b)console.log('one errors',seed,k,a,b);bump(k+' err '+(typeof a==='string'?a:b));continue}
 if(!a.every((r,i)=>eq(r[0],b[i][0],1e-6))){bump(k+' other estimate');continue}
 bump(k+' n');
 // the intercept left out with far x? compare all
 if(!a.every((r,i)=>r.every((v,j)=>eq(v,b[i][j],1e-6*(o&&i===0?100:1))))){bump(k+' PERM');if(shown++<8)console.log(seed,k,t,n,JSON.stringify(a),JSON.stringify(b),'mid',JSON.stringify(lim('mid',f,{x,y,g},t,level)),n<=20?JSON.stringify({x,y,g,perm}):'')}
}
console.log(Object.entries(cnt).sort().map(e=>e.join(': ')).join('\n'));
