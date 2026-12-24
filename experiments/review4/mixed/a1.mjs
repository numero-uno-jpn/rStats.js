import {N,O,rng,T,rel,maxrel} from "./h.mjs";
const lib=process.argv[2]==='old'?O:N;
const tr=[[0,1],[2000,1],[45000,1],[2.46e6,1],[0,1e6],[0,1e-6],[2000,1e-3],[45000,1e4],[100,1],[1e3,1],[400,1]];
const stat={};const bump=(k,v,info)=>{(stat[k]??=[]).push([v,info])};
const t0=Date.now();
for(let s=1;s<400&&Date.now()-t0<50000;s++){const R=rng(s);const G=4+R.i(8);const m=3+R.i(6);const y=[],x=[],g=[],f=[],z=[];
 const s0=R.u()*3,s1=R.u()*1.5,sx=2;
 for(let k=0;k<G;k++){const a=R.n()*s0,b=R.n()*s1;const mk=Math.max(2,m-R.i(3));for(let j=0;j<mk;j++){const xx=Math.round((R.n()*sx)*16)/16;x.push(xx);g.push("g"+k);f.push("abc"[(j+k)%3]);z.push(R.n());y.push(1+.5*xx+a+b*xx+R.n())}}
 const REML=s%2===0;const form=["y ~ x + (x | g)","y ~ x * f + (x | g)","y ~ x + z + (x | g)","y ~ f + z + x + (x | g)"][s%4];
 const run=(c,u)=>{const d={y,x:x.map(v=>(v+c)*u),g,f,z};const fit=lib.lmer(form,d,{REML});
  const jx=fit.fixefNames?.indexOf("x")??-1;const names=lib.lmerSummary(fit).coefTable?.names;
  return {fit,d}};
 const base=T(()=>run(0,1));if(base.err)continue;
 const q=(r,c,u)=>{const o={};const {fit,d}=r;const su=lib.lmerSummary(fit);const nm=fit.fixefNames??su.names;const j=(su.names??nm).indexOf("x");
  o.dev=fit.logLik+(REML?Math.log(u)*0:0);o.dev=fit.deviance;o.sigma=fit.sigma;o.b=(fit.fixef[j]*u);o.se=fit.coefTable.stdError[j]*u;o.df=su.df[j];
  o.t=su.tValue[j];
  if(REML){const k=lib.lmerSummary(fit,{ddf:"Kenward-Roger"});o.kdf=k.df[j];o.kse=k.stdError[j]*u;}
  o.fitted=fit.fitted;o.sing=fit.singular?1:0;const v=fit.varCorr[0];o.sdx=v.sd[1]*u;
  const p=lib.lmerPredict(fit,{newdata:{x:[c*u,(c+1)*u],g:["g0","g1"],f:["a","b"],z:[0,1],y:[0,0]},seFit:true});o.pf=p.fit;o.ps=p.seFit;
  const jn=su.names??nm;
  for(const ty of ["I","II"]){const a=lib.lmerAnova(fit,{type:ty});a.terms.forEach((n,i)=>{if(ty==="I"&&form.includes("*")&&n==="f"&&false)return;o["F"+ty+n]=a.F[i];o["D"+ty+n]=a.denDF[i]})}
  const a=lib.lmerAnova(fit,{type:"III"});a.terms.forEach((n,i)=>{if(n==="f"&&form.includes("*"))return;o["F3"+n]=a.F[i]});
  return o};
 const b=T(()=>q(base,0,1));if(b.err){if(s<8)console.log("base",s,b.err);continue}
 for(const [c,u] of tr.slice(1)){const o=T(()=>q(run(c,u),c,u));if(o.err){bump("ERR "+c+"/"+u,1,[s,o.err]);continue}
  for(const k in b){const tol=k==="sdx"||k[0]==="p"||k==="fitted"?1:k[0]==='F'?.5:0;const v=maxrel(b[k],o[k],tol);bump(k+" ",v,[s,c,u,form,REML,k==='fitted'?'':b[k],k==='fitted'?'':o[k],"dev",b.dev,o.dev])}}
}
for(const k in stat){const a=stat[k].sort((p,q)=>q[0]-p[0]);const bad=a.filter(v=>v[0]>(k==='dev '?1e-7:1e-3));console.log(k,"n",a.length,"bad",bad.length,"max",a[0][0].toExponential(1),bad.slice(0,k.startsWith('ERR')?2:2).map(v=>JSON.stringify(v[1])).join("\n      "))}
