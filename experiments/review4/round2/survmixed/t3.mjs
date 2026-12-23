import {rng} from "./h.mjs";
const M={};for(const L of ["new","mid","old"]){M[L]=await import("../lib/"+L+".mjs");M[L].setWarningHandler?.(()=>{})}
const S=v=>JSON.stringify(v,(k,x)=>typeof x==="number"?(Number.isFinite(x)?+x.toPrecision(5):String(x)):x);
const cnt={};
for(let s=1;s<40;s++){const r=rng(s),n=60;const year=Array.from({length:n},()=>2000+Math.floor(r.u()*20)+(s%2?0:Math.round(r.u()*100)/100)),birth=year.map(()=>1930+Math.floor(r.u()*40)),age=year.map((y,i)=>y-birth[i]),f=year.map(()=>r.pick(["a","b"]));const t=age.map((a,i)=>-Math.log(r.u())*Math.exp(-.03*(a-50)-.02*(year[i]-2010))),st=t.map(()=>r.u()<.8?1:0);
for(const [rhs,sp] of [["f + age + birth + year","f"],["f + year + I(year^2) + age + birth","f"],["f + year+I(year^2)+I((year-2010)^2)","f"],["f*year + age + birth","f"]])for(const L of ["new","mid","old"])for(const fn of ["coxph","lm"]){const m=M[L];let k;try{const fit=fn==="coxph"?m.coxph("Surv(t,st)~"+rhs,{t,st,f,year,birth,age}):m.lm("t~"+rhs,{t,st,f,year,birth,age});const e=m.emmSummary(m.emmeans(fit,"f"));k=e.data.emmean.some(Number.isNaN)?"NaN":"ok"}catch(e){k=e.message.slice(0,60)}
k=[fn,rhs,L,k].join(" | ");cnt[k]=(cnt[k]||0)+1}}
for(const k of Object.keys(cnt).sort())console.log(k,cnt[k])
