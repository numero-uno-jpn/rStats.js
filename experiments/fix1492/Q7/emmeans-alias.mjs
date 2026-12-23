// S1: emmeans with an aliased column, against the model without it. node s1.mjs <bundle> [sets]
import {rng} from "./rv.mjs";
const m=await import(process.argv[2]);m.setWarningHandler?.(()=>{});
const sets=+(process.argv[3]??6);
export const fits={
 lm:(r,d)=>m.lm("y~"+r,d),glm:(r,d)=>m.glm("t~"+r,d,{family:"Gamma",link:"log"}),aov:(r,d)=>m.aov("y~"+r,d),
 lmer:(r,d)=>m.lmer("y~"+r+"+(1|g)",d),glmer:(r,d)=>m.glmer("t~"+r+"+(1|g)",d,{family:"Gamma",link:"log"}),
 coxph:(r,d)=>m.coxph("Surv(t,st)~"+r,d),coxme:(r,d)=>m.coxme("Surv(t,st)~"+r+"+(1|g)",d),
 clm:(r,d)=>m.clm("o~"+r,d),clmm:(r,d)=>m.clmm("o~"+r+"+(1|g)",d),polr:(r,d)=>m.polr("o~"+r,d),
 manova:(r,d)=>m.manova("cbind(y,y2)~"+r,d),survreg:(r,d)=>m.survreg("Surv(t,st)~"+r,d),
};
const cnt={};
for(let s=1;s<=sets;s++){const r=rng(s),n=60,d={year:[],birth:[],f:[],y:[],y2:[],t:[],st:[],g:[],o:[],age:[],h:[]};
 for(let i=0;i<n;i++){const Y=2000+Math.floor(r.u()*20),B=1930+Math.floor(r.u()*40);d.year.push(Y);d.birth.push(B);d.age.push(Y-B);d.f.push(r.pick(["a","b"]));d.g.push("g"+i%6);
  const e=(Y-B-50)*.03;d.y.push(e+r.z());d.y2.push(e*.5+r.z());d.t.push(-Math.log(r.u())*Math.exp(-e));d.st.push(r.u()<.8?1:0);d.o.push("ABC"[Math.min(2,Math.max(0,Math.round(e+1+r.z())))])}
 for(const [k,fit] of Object.entries(fits))for(const [full,part,spec] of [["f+year+I(year^2)+age+birth","f+year+I(year^2)+age","f"],["f+year+age+birth","f+year+age","f"],["f+year+I(year^2)+age+birth","f+year+I(year^2)+age","at"],["f*(year+I(year^2))+I((year-3)^2)","f*(year+I(year^2))","year"]]){
  let o;const go=rhs=>{const q=fit(rhs,d);const at=spec==="year"?{at:{year:[2004,2009.5]}}:spec==="at"?{at:{birth:[1950]}}:{};const g=m.emmeans(q,spec==="year"?["f","year"]:"f",at);const e=m.emmSummary(g).data,c=m.emmSummary(m.contrast(g,"pairwise")).data;return [e.emmean??e.response??e["mean.class"],e.SE,c.estimate,c.SE]};
  try{const a=go(full);const b=spec==='at'?a:go(part);
   if(spec==="at"){o="means "+(a[0].every(Number.isNaN)?"NaN":"GIVEN")+" contrast "+(a[2].some(Number.isNaN)?"NaN":"given")}
   else{const nan=a.flat().filter(Number.isNaN).length;const w=Math.max(...a.map((v,i)=>{const S=Math.max(...b[i].map(Math.abs));return Math.max(...v.map((x,j)=>Math.abs(x-b[i][j])/S))}));o=nan?"NaN":w<1e-6?"equal":"differs "+w.toExponential(0)}}catch(e){o="ERR "+e.message.slice(0,60)}
  const c=(k+" "+full+" "+spec).padEnd(50)+o;cnt[c]=(cnt[c]??0)+1}}
for(const k of Object.keys(cnt))console.log(k,cnt[k]);
