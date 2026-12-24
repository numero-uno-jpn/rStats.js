import * as N from '../lib/new.mjs';import * as M from '../lib/mid.mjs';import * as O from '../lib/old.mjs';import{u,z,seed,rel}from'./util.mjs';
seed(+process.argv[2]||1);const T0=Date.now();let n=0,cnt={};const ex={};const note=(k,o)=>{cnt[k]=(cnt[k]||0)+1;(ex[k]??=[]).length<1&&ex[k].push(o)};
let r0=N.metacum(N.metaprop([1,2,3],[10,12,15]));console.log(Object.keys(r0));
while(Date.now()-T0<45000){n++;const k=3+Math.floor(u()*5);const eq=u()<.4;const nn=Array.from({length:k},()=>4*(2+Math.floor(u()*15))),e=nn.map(a=>eq?(u()<.7?a/4:Math.floor(u()*a)):Math.floor(u()*(a+1)));
for(const kind of['glmm','prop','gen']){const mk=(L,idx,common)=>kind==='glmm'?L.metapropGlmm(idx.map(i=>e[i]),idx.map(i=>nn[i])):kind==='prop'?L.metaprop(idx.map(i=>e[i]),idx.map(i=>nn[i])):L.metagen(idx.map(i=>e[i]/nn[i]*5),idx.map(i=>1/Math.sqrt(nn[i])));
if(kind==='glmm'&&u()<.7)continue;const all=e.map((_,i)=>i);let m;try{m=mk(N,all)}catch(x){note(kind+' '+x.message.slice(0,60),{e,nn});continue}
for(const fn of['metacum','metainf'])for(const pooled of['common','random']){let r;try{r=N[fn](m,{pooled})}catch(x){note(kind+' '+fn+' '+x.message.slice(0,60),{e,nn});continue}
all.forEach(j=>{const idx=fn==='metacum'?all.filter(i=>i<=j):all.filter(i=>i!==j);let s;try{s=mk(N,idx)}catch(x){note(kind+' sub '+x.message.slice(0,60),{e:idx.map(i=>e[i]),nn:idx.map(i=>nn[i])});return}
const T=pooled==='common'?s['TE.common']:s['TE.random'],S=pooled==='common'?s['seTE.common']:s['seTE.random'];for(const[a,b,q]of[[r.TE[j],T,'TE'],[r.seTE[j],S,'se'],[r.tau2?.[j]+1e-3,s.tau2+1e-3,'tau2']])if(!(Math.abs(a-b)<=1e-6*(1+Math.abs(b)))&&!(Number.isNaN(a)&&Number.isNaN(b)))note(`${kind} ${fn} ${pooled} ${q}`,{a,b,j,idxn:idx.length,e,nn})})}}}
console.log(n,cnt);for(const k in ex)console.log(k,JSON.stringify(ex[k][0]).slice(0,400));
