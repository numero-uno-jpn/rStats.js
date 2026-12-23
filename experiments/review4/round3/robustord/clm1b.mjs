import {N,M,O,rng,cmp3,run} from "./h.mjs";
const seed0=+process.argv[2]||0,T={},tm={};let t0=Date.now();
const nat={};
for(let s=1+seed0;s<=seed0+200&&Date.now()-t0<56000;s++){const r=rng(s),n=r.int(40,150);
const x=Array.from({length:n},()=>r.z()),z=x.map(()=>r.u()*4),g=x.map(()=>r.pick(["a","b","c"])),h=x.map(()=>r.pick(["u","v"])),w=x.map(()=>r.pick([1,2,3])),off=x.map(()=>r.z()*.5);
const K=r.pick([3,4,5]);const y=x.map((v,i)=>{const e=v*.8+.3*z[i]+(g[i]=="b"?.7:0)+(h[i]=="v"?1:.7)*Math.log(1/(1-r.u())-1+1e-9)*-1;const cuts=[-1.2,0,1.2,2.2].slice(0,K-1);return "L"+(1+cuts.filter(c=>e>c).length)});
const x2=x.map(v=>2*v);const d={y,x,z,g,h,w,off,x2};
const f=r.pick(["y ~ x","y ~ x + z","y ~ x * g","y ~ g","y ~ 0 + x","y ~ 0 + g + x","y ~ x + I(x^2)","y ~ x + g + offset(off)","y ~ 1","y ~ x + x2 + z","y ~ g * h"]);
const o={link:r.pick(["logit","probit","cloglog","loglog","cauchit"]),threshold:r.pick(["flexible","flexible","symmetric","symmetric2","equidistant"])};
if(r.u()<.3)o.weights="w";if(r.u()<.35)o.scale=r.pick(["~ h","~ z","~ g"]);if(r.u()<.35)o.nominal=r.pick(["~ h","~ z","~ h + z"].filter(q=>!(q.includes("z")&&f.includes("z"))&&!(q.includes("h")&&f.includes("h"))));if(!o.nominal)delete o.nominal;
const lab=s+" "+f+" "+JSON.stringify(o)+" n"+n+" K"+K;const F={};const fit=m=>F[m===N?"n":m===M?"m":"o"]??=m.clm(f,d,o);
const q=run(()=>fit(N)),q2=run(()=>fit(O));if(q.e||q2.e){nat[(q.e??"ok")+" / "+(q2.e??"ok")]=(nat[(q.e??"ok")+" / "+(q2.e??"ok")]??0)+1;if(q.e&&!q2.e)console.log("NEWERR fit",lab,q.e);continue}
if(q.v.convergence.code!==0||q2.v.convergence.code!==0){const k="conv "+q.v.convergence.code+" "+q2.v.convergence.code;nat[k]=(nat[k]??0)+1;if(q2.v.convergence.code===0)console.log("CONV",lab,q.v.convergence);continue}
const go=(k,fn,tol=1e-5)=>{if(s>=40)for(const[nm,m] of [["new",N],["mid",M],["old",O]]){const t=performance.now();console.log("go",k,nm,lab);run(()=>fn(m,fit(m)));const e=performance.now()-t;console.log("   ",e|0)}T[k]??={show:3};const t1=performance.now();cmp3(k+" "+lab,m=>fn(m,fit(m)),tol,1e-4,T[k])};
go("fit",(m,F)=>[F.coefficients,F.logLik]);go("sum",(m,F)=>m.clmSummary(F));go("prof",(m,F)=>m.clmConfint(F),1e-4);go("wald",(m,F)=>m.clmConfint(F,{method:"wald"}));
if(s%2){go("slice",(m,F)=>m.clmSlice(F,{grid:9}));go("nom",(m,F)=>m.clmNominalTest(F),1e-4);go("sc",(m,F)=>m.clmScaleTest(F),1e-4)}
if(f!="y ~ 1")for(const ty of ["I","II","III"])if(s%3==0)go("an"+ty,(m,F)=>m.clmAnova(F,{type:ty}));go("cv",(m,F)=>m.clmConvergence(F),1e-2);
const nd={x:[0,1,-1],z:[1,2,3],g:["a","b","c"],h:["u","v","u"],off:[0,.1,.2],x2:[0,2,-2]};
for(const type of ["prob","cum.prob","linear.predictor"])go("pred"+type,(m,F)=>m.clmPredict(F,{newdata:nd,type,seFit:true,interval:true}));
if(/g/.test(f))for(const mode of ["latent","linear.predictor","cum.prob","exc.prob","prob","mean.class","scale"]){if(mode=="scale"&&!o.scale)continue;go("emm "+mode,(m,F)=>{const e=m.emmeans(F,"g",{mode});return [e,m.contrast?m.contrast(e,"pairwise"):0]})}
if(/x/.test(f)&&/g/.test(f))go("emt",(m,F)=>m.emtrends(F,"g",{var:"x"}));
}
for(const k in T)delete T[k].show;console.log(T,nat,Date.now()-t0);
