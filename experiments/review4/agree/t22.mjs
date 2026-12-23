import * as N from '../lib/new.mjs'; import * as O from '../lib/old.mjs'; import {R,Z,A,pick,T,near,mean} from './lib.mjs';
let bad={};const B=(k,o)=>{(bad[k]??=[]).push(o)};let c=0;
// bootTTOST glass: interval of the SMD vs simulation / contains estimate, unit invariance
console.log(JSON.stringify(N.bootTTOST([1,2,3,4,5.5,2],[2,3,5,1,2,2],{eqb:1,glass:'glass1',R:99})).slice(0,700));
for(let k=0;k<150;k++){const paired=R()<.5,n=5+Math.floor(R()*10),x=A(n,()=>+(1+2*Z()).toFixed(1)),y=x.map(v=>+(paired?.7*v+Z():Z()).toFixed(1));const o={eqb:1,R:99,paired,glass:pick([undefined,'glass1','glass2'])};
 N.setSeed(3);const a=T(()=>N.bootTTOST(x,y,o));N.setSeed(3);const b=T(()=>N.bootTTOST(x.map(v=>v*10),y.map(v=>v*10),{...o,eqb:10}));if(a.err||b.err){globalThis.E=a.err;if(!!a.err!==!!b.err)B('err',[a.err,b.err,x,y,o]);continue}c++;
 if(!c++)console.log(a.err??"ok");const f=r=>[r.smd?.estimate,r.smd?.se,...(r.smd?.confInt??[])];f(a).forEach((v,i)=>{if(!near(v,f(b)[i],1e-6))B('unit',[v,f(b)[i],i,o,x,y])});if(!(a.smd.confInt[0]<=a.smd.estimate&&a.smd.estimate<=a.smd.confInt[1]))B('contain',[f(a),o,x,y])}
// smooth: binormal directions, few points
for(let k=0;k<3000;k++){const n=2+Math.floor(R()*8),m=2+Math.floor(R()*8);const a=A(n,()=>Math.round(3*Z())),b=A(m,()=>Math.round(3*Z()+pick([0,3])));const dir=pick(['<','>']);const r=N.roc({controls:a,cases:b},{direction:dir});const s=T(()=>N.smoothRoc(r)),o=T(()=>O.smoothRoc(O.roc({controls:a,cases:b},{direction:dir})));
 if(s.err&&!o.err&&![...o.sensitivities,...o.specificities].some(Number.isNaN))B('newerr '+s.err,[a,b,dir,O.auc?r.auc:0]);if(!s.err&&!o.err&&s.sensitivities.some((v,i)=>v!==o.sensitivities[i]))B('chg',[a,b]);}
console.log(c,globalThis.E);for(const k in bad)console.log(k,bad[k].length,JSON.stringify(bad[k].slice(0,3)).slice(0,700));
