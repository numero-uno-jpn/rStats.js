import {N,O,rng,T,maxrel} from "./h.mjs";
// emmeans, emtrends, jointTests, simulate, confint, boot under shift/scale; lib new and old
const st={};const add=(k,v,i)=>{(st[k]??=[]).push([v,i])};const t0=Date.now();let cnt=0;
for(let s=1;Date.now()-t0<54000;s++){const R=rng(s*37);const kind=s%2?"lmer":"glmer";const d={y:[],x:[],g:[],f:[],z:[]};const G=7+R.i(5);for(let k=0;k<G;k++){const a=R.n(),b=R.n()*.6;for(let j=0;j<7;j++){const x=Math.round(R.n()*64)/64;d.x.push(x);d.z.push(R.n());d.g.push("g"+k);d.f.push("abc"[R.i(3)]);const e=a+.4*x+b*x;d.y.push(kind==='lmer'?e+R.n():+(R.u()<1/(1+Math.exp(-e))))}}
 const form=["y ~ x * f + (x | g)","y ~ x + f + (x | g)","y ~ f + x + (1 | g)"][s%3];const opt=kind==='lmer'?{REML:s%4<2}:{family:"binomial"};
 const q=(c,u)=>{const e={...d,x:d.x.map(v=>(v+c)*u)};const f=N[kind](form,e,opt);const r={};const m=N.emmeans(f,"f");const S=N.emmSummary(m);r.em=[S.data.emmean,S.data.SE,S.data.df].flat();const p=N.emmSummary(N.contrast(m,"pairwise"));r.pw=[p.data.estimate,p.data.SE,p.data.df,p.data["p.value"]??p.data.pValue].flat();
  const tr=N.emmSummary(N.emtrends(f,"f",{var:"x"}));const tn=Object.keys(tr.data);r.tr=[...tr.data[tn.find(v=>/trend/.test(v))].map(v=>v*u),...tr.data.SE.map(v=>v*u),...tr.data.df];
  r.sim=(kind==='lmer'?N.simulateLmer:N.simulateGlmer)(f,{nsim:2,seed:4}).flat();r.simU=(kind==='lmer'?N.simulateLmer:N.simulateGlmer)(f,{nsim:2,seed:4,useU:true}).flat();
  r.res=f.residuals??f.pearsonResiduals;r.sres=(kind==='lmer'?N.lmerSummary:N.glmerSummary)(f).scaledResiduals??[];
  if(kind==='lmer'){const st=N.lmerStep(f);r.step=[st.random.pValue,st.fixed.pValue,st.fixed.F].flat();const k=opt.REML?N.lmerAnova(f,{type:"II",ddf:"Kenward-Roger"}):{F:[]};}
  return r};
 const b=T(()=>q(0,1));if(b.err){add("BERR "+b.err,1,s);continue}cnt++;for(const [c,u] of [[1990,1],[45000,1],[0,1e5],[0,1e-5],[300,1]]){const o=T(()=>q(c,u));if(o.err){add("ERR",1,[s,form,c,u,o.err]);continue}for(const k in b)add(k,maxrel(b[k],o[k],k==='step'?1e-2:1),[s,kind,form,c,u,b[k].slice(0,12),o[k].slice(0,12)])}}
console.log(cnt);for(const k in st){const a=st[k].sort((p,q)=>q[0]-p[0]);const b=a.filter(v=>v[0]>1e-3);console.log(k,a.length,"bad",b.length,a[0][0].toExponential(1));b.slice(0,3).forEach(v=>console.log("    ",v[0].toExponential(1),JSON.stringify(v[1]).slice(0,500)))}
