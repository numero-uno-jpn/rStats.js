// profile / confint vs direct fits with the component fixed and no start
import * as N from '../lib/new.mjs';import{u,z,seed}from'./util.mjs';
seed(+process.argv[2]||1);const T0=Date.now();let n=0,cnt={};const ex={};
const note=(k,o)=>{cnt[k]=(cnt[k]||0)+1;(ex[k]??=[]).length<2&&ex[k].push(o)};
while(Date.now()-T0<50000){const G=4+Math.floor(u()*5),J=2+Math.floor(u()*3);const id=[],inn=[];for(let g=0;g<G;g++)for(let j=0;j<J;j++)if(u()<.85){id.push('g'+g);inn.push(j+1)}
const k=id.length;if(k<7||new Set(inn).size<J)continue;const sp=u()*1.2;const v=id.map(()=>+(10**(sp*z()-1)).toPrecision(3));const b=Object.fromEntries(id.map(g=>[g,z()*.7*(u()<.6)]));const y=id.map((g,i)=>+(b[g]+Math.sqrt(v[i])*z()+.5*z()*(inn[i]===1)).toFixed(3));
const method=u()<.5?'REML':'ML';const kind=u()<.6?'2s':'CS';const o={method,data:{id,inn},...(kind==='2s'?{random:['~ 1 | id','~ 1 | inn']}:{random:'~ inn | id',struct:'CS'})};const f=N.rmaMv(y,v,o);const llm=f['fit.stats'][method].ll;n++;
const comps=kind==='2s'?[['sigma2',1],['sigma2',2]]:[['tau2',1],['rho',1]];
for(const[c,i]of comps){const P=N.profileRmaMv(f,{[c]:i,steps:8});P.x.forEach((x,q)=>{const oo={...o,[c]:c==='sigma2'?(i===1?[x,null]:[null,x]):x};let d;try{d=N.rmaMv(y,v,oo)['fit.stats'][method].ll}catch{return}if(d>P.ll[q]+1e-4)note('profile below '+c,{d:d-P.ll[q],x,y,v,o,f:[f.sigma2,f.tau2,f.rho]});if(P.ll[q]>llm+1e-5)note('profile above fit '+c,{x,ll:P.ll[q],llm,y,v,o})});
const C=N.confintRmaMv(f,{[c]:i}).random[0];const e=C.estimate;if(C['ci.lb']>e||C['ci.ub']<e)note('ci excl',{C,y,v,o});
const at=x=>N.rmaMv(y,v,{...o,[c]:c==='sigma2'?(i===1?[x,null]:[null,x]):x})['fit.stats'][method].ll;for(const s of['ci.lb','ci.ub']){const w=C[s];if(w>(c==='rho'?-1/(J-1)+1e-9:0)&&w<(c==='rho'?1:1e300)){const g=llm-at(w)-3.841458820694124/2;if(Math.abs(g)>1e-3)note('ci end '+c,{s,w,e,g,y,v,o})}}}}
console.log(n,cnt);for(const k in ex)console.log(k,JSON.stringify(ex[k][0],(k,v)=>typeof v==='number'?+v.toPrecision(9):v).slice(0,1300));
