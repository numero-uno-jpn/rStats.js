import {N,O,rng,T,rel,maxrel} from "./h.mjs";
const kind=process.argv[2]??'lmer';const lib=process.argv[3]==='old'?O:N;const from=+(process.argv[4]??1);
const stat={};const bump=(k,v,info)=>{(stat[k]??=[]).push([v,info])};const t0=Date.now();let n=0;
const forms=kind==='lmer'?["y ~ x + (x | g)","y ~ x + f + (x + z | g)","y ~ x * z + (x | g) + (1 | h)","y ~ f + x + (x || g)","y ~ z + x + (0 + x | g)","y ~ x + z + (1 | g)","y ~ x + (x | g) + (x | h)","y ~ f + z + (x | g)"]
 :["y ~ x + (x | g)","y ~ x + f + (1 | g)","y ~ f + x + (x || g)","y ~ x + z + (1 | g) + (1 | h)","y ~ f + z + (x | g)"];
for(let s=from;Date.now()-t0<52000;s++){n++;const R=rng(s*7919);const G=8+R.i(8);const d={y:[],x:[],g:[],h:[],f:[],z:[],w:[],o:[]};
 const s0=.5+R.u(),s1=.2+R.u()*.8,sx=[1,8,.1][s%3];const fam=["binomial","poisson","Gamma"][s%3===2?2:s%2];
 for(let k=0;k<G;k++){const a=R.n()*s0,b=R.n()*s1;for(let j=0;j<6+R.i(5);j++){const u=Math.round(R.n()*64)/64;const x=u*sx;const h=R.i(5);const e=a+.5*u+b*u+(h-2)*.3;d.x.push(x);d.g.push("g"+k);d.h.push("h"+h);d.f.push("abc"[R.i(3)]);d.z.push(R.n());d.w.push([0,1,2,.5,1][R.i(5)]);d.o.push(R.n());
  d.y.push(kind==='lmer'?e+R.n():fam==='binomial'?+(R.u()<1/(1+Math.exp(-e))):fam==='poisson'?(()=>{let l=Math.exp(-Math.exp(Math.min(e,3))),q=1,c=-1;do{q*=R.u();c++}while(q>l);return c})():Math.exp(e*.5)*(.2+R.u()))}}
 const form=forms[s%forms.length];const opt=kind==='lmer'?{REML:R.u()<.6}:{family:fam,link:fam==='Gamma'?'log':undefined};if(!opt.link)delete opt.link;
 if(kind!=='lmer'&&R.u()<.2)opt.nAGQ=0;
 if(R.u()<.4&&!(kind!=='lmer'&&fam!=='Gamma'))opt.weights=R.u()<.5?"w":d.w;if(R.u()<.3)opt.offset="o";if(R.u()<.3){d.x[3]=NaN;d.y[9]=null;d.w[12]=NaN}
 const run=(c,u)=>{const e={...d,x:d.x.map(v=>(v+c)*u)};const L=lib;const o={};
  const t9=performance.now();const fit=kind==='lmer'?L.lmer(form,e,opt):L.glmer(form,e,opt);if(performance.now()-t9>3000)console.log("SLOW",s,form,JSON.stringify(opt).slice(0,60),c,u,(performance.now()-t9).toFixed(0));;const j=fit.fixefNames.indexOf("x"),i0=0;
  o.crit=kind==='lmer'?(opt.REML?fit.REMLcrit-2*0:fit.deviance):fit.logLik; if(kind==='lmer'&&opt.REML)o.crit-=2*Math.log(1);
  o.sigma=fit.sigma;o.fitted=fit.fitted;o.sing=+fit.singular;o.warn=fit.warnings.length?1:0;
  // back-transform: beta0' = beta0 + c*u*beta_x ; interactions x:z shift z
  const nm=fit.fixefNames;const p=nm.length;const A=Array.from({length:p},(_,a)=>Array.from({length:p},(_,b)=>+(a===b)));
  if(j>=0){A[0][j]=c*u;A[j][j]=u;const jz=nm.indexOf("x:z");if(jz>=0){A[nm.indexOf("z")][jz]=c*u;A[jz][jz]=u}}
  const mul=(P,Q)=>P.map(r=>Q[0].map((_,k)=>r.reduce((t,v,m)=>t+v*Q[m][k],0)));const tr=M=>M[0].map((_,k)=>M.map(r=>r[k]));
  const V=mul(mul(A,fit.vcov),tr(A));const sd=V.map((r,i)=>Math.sqrt(r[i]));
  o.bt=A.map((r,i)=>r.reduce((t,v,k)=>t+v*fit.fixef[k],0)/sd[i]);o.v=V.map((r,i)=>r.map((v,k)=>v/sd[i]/sd[k]));o.sdd=sd.slice();o.se=j>=0?fit.coefTable.stdError[j]*u:0;
  const nd={x:[c*u,(c+sx)*u,(c-sx)*u],g:["g0","g1","g2"],h:["h0","h1","h1"],f:["a","b","c"],z:[0,1,-1],o:[0,0,0],w:[1,1,1]};
  const P=kind==='lmer'?L.lmerPredict:L.glmerPredict;const a=P(fit,{newdata:nd,seFit:true});o.pf=a.fit;o.ps=a.seFit;const q=P(fit,{newdata:nd,seFit:true,reForm:false});o.qf=q.fit;o.qs=q.seFit;const pp=P(fit,{seFit:true});o.ips=pp.seFit;
  if(kind==='lmer'){const D=["Satterthwaite"];if(opt.REML)D.push("Kenward-Roger");for(const ddf of D){const su=L.lmerSummary(fit,{ddf});if(j>=0)o["df"+ddf]=[su.df[j],su.tValue[j]];
    const Lm=A.map(r=>r);const c0=L.lmerContest(fit,[A[0]],{joint:false,ddf});o["c0"+ddf]=[c0.df??c0.rows?.[0]?.df].flat();const jt=L.lmerContest(fit,A,{ddf});o["J"+ddf]=[jt.F,jt.numDF,jt.denDF];
    for(const type of ["I","II","III"]){const an=L.lmerAnova(fit,{type,ddf});an.terms.forEach((t,i)=>{if(form.includes("*")&&t==="z")return;o["A"+type+ddf]=[...(o["A"+type+ddf]??[]),an.F[i],an.denDF[i]]})}}
   const rv=L.ranova(fit);if(!form.includes("(0 +")&&!form.includes("||"))o.ranova=(rv.chisq??rv.LRT??rv.logLik).slice(0);}
  else {const c=L.confintGlmer(fit,{method:"Wald"});}
  return o};
 const b=T(()=>run(0,1));if(b.err){bump("BASEERR "+b.err.slice(0,90),1,[s,form]);continue}
 for(const [c,u] of [[100,1],[2000,1],[45000,1],[2.46e6,1],[0,1e6],[0,1e-6],[45000,1e-3]]){if(c&&(form.includes("||")||form.includes("(0")))continue;const o=T(()=>run(c*sx,u));if(o.err){bump("ERR",1,[s,form,opt.family,c,u,o.err]);continue}
  if(kind==='lmer'&&opt.REML)o.crit+=0;
  const sc=b.crit;for(const k in b){if(k==='crit'&&opt.REML){continue}
   const v=maxrel(b[k],o[k],['crit','sigma','se'].includes(k)||/^df|^c0/.test(k)?0:k[0]==='A'||k[0]==='J'?.1:1);bump(k,v,[s,c,u,form,opt.REML??opt.family,'w',!!opt.weights,'agq',opt.nAGQ,['fitted','ips'].includes(k)?'':b[k],['fitted','ips'].includes(k)?'':o[k],"sig",b.sigma,o.sigma,"crit",b.crit,o.crit])}}}
console.log("sets",n);
for(const k in stat){const a=stat[k].sort((p,q)=>q[0]-p[0]);const tol=k==='crit'?1e-6:1e-3;const bad=a.filter(v=>v[0]>tol);console.log(k,"n",a.length,"bad",bad.length,"max",a[0][0].toExponential(1));for(const v of bad.slice(0,k==='ERR'?8:2))console.log("     ",v[0].toExponential(1),JSON.stringify(v[1]).slice(0,300))}
