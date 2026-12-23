import * as N from '../lib/new.mjs';import * as M from '../lib/mid.mjs';import * as O from '../lib/old.mjs';import{u,z,seed}from'./util.mjs';
seed(+process.argv[2]||1);const T0=Date.now();let n={},cnt={},slow=[];const ex={};
const note=(k,o)=>{cnt[k]=(cnt[k]||0)+1;(ex[k]??=[]).length<1&&ex[k].push(o)};
const kinds=process.argv[3]?.split(',')??['CAR','SPEXP','SPGAU','GEN','2inner','2s','CS','DIAG','UN','HCS','id+CS'];
while(Date.now()-T0<50000){const kind=kinds[Math.floor(u()*kinds.length)];const G=4+Math.floor(u()*3),J=2+Math.floor(u()*2);const id=[],inn=[],x=[];
for(let g=0;g<G;g++)for(let j=0;j<J;j++)if(u()<.85){id.push('g'+g);inn.push(j+1);x.push(+(z()).toFixed(1))}
const k=id.length;if(k<7||new Set(inn).size<J)continue;const sp=u()*1.2;const v=id.map(()=>+(10**(sp*z()-1)).toPrecision(3));const b=Object.fromEntries(id.map(g=>[g,z()*.7*(u()<.6)]));const y=id.map((g,i)=>+(b[g]+Math.sqrt(v[i])*z()+.5*z()*(inn[i]===1)).toFixed(3));
const method=u()<.5?'REML':'ML';const mod=u()<.4;
const mk=(perm,sy,sx)=>{const D={id:perm.map(i=>id[i]),inn:perm.map(i=>inn[i]),x:perm.map(i=>x[i]*1),obs:perm.map(i=>'o'+i),ob2:perm.map(i=>'p'+(i%3))};const o={method,data:D};if(mod)o.mods=perm.map(i=>[x[i]*sx+(sx===1?0:2000)]);
if(kind==='2s')o.random=['~ 1 | id','~ 1 | inn'];else if(kind==='2inner'){o.random=['~ inn | id','~ ob2 | inn'];o.struct=['CS','ID']}else if(kind==='id+CS'){o.random=['~ 1 | obs','~ inn | id'];o.struct='CS'}else if(kind==='GEN'){o.random='~ x | id';o.struct='GEN'}else{o.random='~ inn | id';o.struct=kind}
return [perm.map(i=>y[i]*sy),perm.map(i=>v[i]*sy*sy),o]};
const id0=y.map((_,i)=>i),pm=id0.map(i=>[u(),i]).sort((a,b)=>a[0]-b[0]).map(a=>a[1]);const p=mod?2:1;
const res=[];for(const[nm,pp,sy,sx]of[['base',id0,1,1],['all',pm,1e4,10]]){const a=mk(pp,sy,sx);let f;const t=Date.now();try{f=N.rmaMv(...a)}catch(e){note('err '+kind+' '+e.message.slice(0,70),a);continue}const dt=Date.now()-t;if(dt>2500)slow.push([kind,dt,k]);
let l=f['fit.stats'][method].ll+(method==='REML'?(k-p):k)*Math.log(sy);if(method==='REML'&&mod&&sx!==1)l-=0; // check constant includes logdet X'X
res.push([nm,l,f])}
n[kind]=(n[kind]||0)+1;if(!res.length)continue;const top=Math.max(...res.map(r=>r[1]));for(const r of res)if(top-r[1]>1e-5)note(kind+' '+r[0],{d:top-r[1],s:res.map(q=>[q[0],q[1],q[2].sigma2,q[2].tau2,q[2].rho,q[2].gamma2]),a:mk(id0,1,1)});
let o1,m1;try{m1=M.rmaMv(...mk(id0,1,1))['fit.stats'][method].ll;o1=O.rmaMv(...mk(id0,1,1))['fit.stats'][method].ll}catch{};const b0=res[0][1];if(o1-b0>1e-6)note('old higher '+kind,{d:o1-b0,a:mk(id0,1,1)});if(b0-o1>1e-5)note('OLDshort '+kind,0)}
console.log(n,cnt,'slow',JSON.stringify(slow));for(const k in ex)if(!k.startsWith('OLD'))console.log(k,JSON.stringify(ex[k][0],(k,v)=>typeof v==='number'?+v.toPrecision(9):v).slice(0,1300));
