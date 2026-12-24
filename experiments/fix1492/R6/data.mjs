import {rng,rn} from './own.mjs';
export const ST=['SPEXP','SPLIN','SPSPH','SPGAU','SPRAT'];
export function make(s){const u=rng(s*101+7),st=ST[s%5];const sv=[.3,.1,.03,.01,.003,.001][Math.floor(u()*6)];const n=7+Math.floor(u()*9),no=[1,1,2,3][Math.floor(u()*4)];
 const kind=Math.floor(u()*4),two=u()<.25;const x=Array.from({length:n},()=>Math.round(u()*100)/10),z=x.map(()=>two?Math.round(u()*100)/10:0),g=x.map((_,i)=>'o'+(i%no));
 const D=x.map((a,i)=>x.map((b,j)=>Math.hypot(a-b,z[i]-z[j])));const un=Math.floor(u()*3);let v=x.map(()=>sv*sv*(un===1?Math.exp(1.5*rn(u)):1));if(un===2)v[Math.floor(u()*n)]*=1e-4;
 const o=x.map((_,i)=>Math.round(rn(u)*10)/10),ph=u()*6,oe=[0,1,2].map(()=>u()<.5?0:rn(u)*.5);
 const f=i=>kind===0?.3*x[i]:kind===1?.3*x[i]+[1,3,10,30][Math.floor(ph)%4]*sv*((x[i]-5)/5)**2:kind===2?Math.sin(x[i]*.5+ph)+.2*z[i]:rn(u)*.6;
 const y=x.map((_,i)=>f(i)+oe[i%no]+Math.sqrt(v[i])*rn(u));const mod=u()<.25,sig=u()<.15,reml=u()<.8;const id=x.map((_,i)=>'i'+(i>>1));
 const X=x.map((_,i)=>mod?[1,o[i]]:[1]);const c={};x.forEach((_,i)=>{});
 const sp={y,v,X,reml,terms:[{struct:st,D,outer:g}],...(sig?{sig:[id]}:{})};
 const sr=two?'~ x + z | g':'~ x | g';
 const opt={data:{x,z,g,id},random:sig?[sr,'~ 1 | id']:sr,struct:st,method:reml?'REML':'ML',...(mod?{mods:o}:{})};
 return {s,st,sv,sp,opt,y,v,tag:[s,st,'n',n,'no',no,'se',sv,'kind',kind,two?'2d':'',['','uneq','precise'][un],mod?'mod':'',sig?'id':'',reml?'REML':'ML'].join(' '),u,o,mod};}
export const parOf=f=>({sigma2:f.sigma2,t:[[f.tau2[0],f.rho[0]]]});
