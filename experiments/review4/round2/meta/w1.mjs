import * as N from '../lib/new.mjs';import * as M from '../lib/mid.mjs';import * as O from '../lib/old.mjs';import{u,z,seed}from'./util.mjs';seed(9);
// QE.Wld where few tables are interior: 1 interior table -> residual 0; interior tables sharing one moderator value -> that of the mean model
let ex={},c={};const T0=Date.now();
while(Date.now()-T0<45000){const k=5,n=20;const ni=1+Math.floor(u()*3);const ai=[],ci=[],yr=[];const yv=1990+Math.floor(u()*30);for(let i=0;i<k;i++){if(i<ni){ai.push(3+Math.floor(u()*10));ci.push(3+Math.floor(u()*10));yr.push(yv+(u()<.0?1:0))}else{const h=u()<.5;ai.push(h?0:2);ci.push(h?2:0);yr.push(1990+Math.floor(u()*30))}}
const nn=ai.map(()=>n);const o={measure:'OR',model:'CM.EL',method:'EE',ai,n1i:nn,ci,n2i:nn};let base;
// reference: EE fit of the interior tables alone without moderator gives sum w(th-mean)^2 
let ref=0;if(ni>1){try{ref=N.rmaGlmm({...o,ai:ai.slice(0,ni),ci:ci.slice(0,ni),n1i:nn.slice(0,ni),n2i:nn.slice(0,ni)})['QE.Wld']}catch{continue}}
for(const[nm,L]of[['new',N],['old',O]])for(const s of[0,2000]){let q;try{q=L.rmaGlmm({...o,mods:yr.map(a=>a-s)})['QE.Wld']}catch(e){const m=nm+s+' '+e.message.slice(0,60);c[m]=(c[m]||0)+1;continue}const K=nm+s+(Math.abs(q-ref)>1e-4?' BAD':' ok');c[K]=(c[K]||0)+1;if(K.includes('BAD'))ex[K]??={q,ref,ai,ci,yr,ni}}}
console.log(c,JSON.stringify(ex));
