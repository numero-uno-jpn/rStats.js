import * as N from './now.mjs';import * as W from '../r26/lib/new.mjs';import {make} from './data.mjs';for(const L of [N,W])L.setWarningHandler?.(()=>{});
const [,,a,b]=process.argv,T0=Date.now();const c={now:0,prev:0};let n=0,flat=0,mxl=0;
for(let s=+a;s<+b&&Date.now()-T0<58000;s++){n++;for(const [k,L] of [['now',N],['prev',W]]){const P=make(s),u=P.u,p=P.y.map((_,i)=>i).sort(()=>u()-.5),q=z=>p.map(i=>z[i]);
 const f=L.rmaMv(P.y,P.v,P.opt),d=P.opt.data;const g=L.rmaMv(q(P.y).map(z=>z*1000),q(P.v).map(z=>z*1e6),{...P.opt,data:{x:q(d.x).map(z=>z*1e3),z:q(d.z).map(z=>z*1e3),g:q(d.g),id:q(d.id)},...(P.mod?{mods:q(P.o)}:{})});
 const j=f.beta.length-1,r=(x,y)=>x===y||Math.abs(x)<1e-6&&Math.abs(y)<1e-6?0:Math.abs(x/y-1);const m=f.warnings.length!==g.warnings.length;if(k==='now'){flat+=f.warnings.length;}
 const D=[Math.abs(f.beta[j]-g.beta[j]/1e3)/f.se[j],r(f.se[0],g.se[0]/1e3),r(f.tau2[0],g.tau2[0]/1e6),f.tau2[0]<1e-8?0:r(f.rho[0],g.rho[0]/1e3)];
 if(m||D.some(z=>z>1e-3)){c[k]++;if(k==='now')console.log(P.tag,m?'WARNINGS '+f.warnings.length+g.warnings.length:'',D.map(z=>z.toExponential(1)).join(),'t',f.tau2[0].toPrecision(4),(g.tau2[0]/1e6).toPrecision(4),'r',f.rho[0].toPrecision(4),(g.rho[0]/1e3).toPrecision(4),'dll',(f['fit.stats'][f.method].ll-g['fit.stats'][f.method].ll-(P.y.length-(f.method==='REML'?f.p:0))*Math.log(1e3)).toExponential(1))}}}
console.log('n',n,'flat',flat,'changed',JSON.stringify(c));
