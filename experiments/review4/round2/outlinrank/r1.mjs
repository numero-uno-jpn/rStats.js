import {L,run,rng,norm,J,S} from "./h.mjs";
const r=rng(5);const n=80,d={o:[],x:[],t:[],e:[],a:[]};for(let i=0;i<n;i++){const x=+norm(r).toFixed(2);d.x.push(x);const e=x+norm(r);d.o.push(["a","b","c"][e<-.5?0:e<.7?1:2]);d.t.push(+(-Math.log(1-r())*10+.1).toFixed(1));d.e.push(r()<.7?1:0);d.a.push(i%2)}
for(const v of ["new","old"]){const m=L[v];const c=run(()=>m.clmConvergence(m.clm("o~x",d)));console.log(v,m.format(c).split("\n").slice(0,30).join("\n"));if(v==="new")console.log(m.format(c,{locale:m.localeJa()}).split("\n").slice(0,16).join("\n"));
 const q=run(()=>m.rmst2(d.t,d.e,d.a,{covariates:d.x.map(z=>[z])}));console.log(typeof q==="string"?q:m.format(q,{locale:m.localeDe()}).split("\n").slice(0,45).join("\n"))
 const f=m.lm("y~t",{y:[1,2,3,4,5,7],t:["","","u","u","v","v"]});console.log(m.format(f).split("\n").slice(0,14).join("\n"));}
// one-row "" across predicts
const m=L.new;const D={...d,g:d.a.map(z=>z+1),y:d.x.map(z=>+(z+norm(r)).toFixed(1))};
const T={loess:()=>m.loessPredict?.(m.loess("y~x",D),[""])??m.predictLoess(m.loess("y~x",D),[""]),surv:()=>m.survregPredict(m.survreg("Surv(t,e)~x",D),{newdata:{x:[""]}}),survN:()=>m.survregPredict(m.survreg("Surv(t,e)~x",D),{newdata:{x:[null]}}),cox:()=>m.survfit(m.coxph("Surv(t,e)~x",D),{newdata:{x:[""]}}).surv?.slice?.(0,3),glmNb:()=>m.glmPredict(m.glm("e~x",D,{family:"binomial"}),{newdata:{x:["",""]},type:"response"}).fit,lda:()=>m.ldaPredict(m.lda("o~x",D),{newdata:{x:[""]}}).posterior};
for(const k in T)console.log(k,S(run(T[k]),160));console.log(Object.keys(m).filter(z=>/loess|cox.*pred/i.test(z)).join(" "));
