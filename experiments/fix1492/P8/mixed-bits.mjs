// Ordinary lmer, glmer, coxme fits: are the results the same to the bit? node mixed-bits.mjs NEW OLD
const N=await import(process.argv[2]),O=await import(process.argv[3]);
const rng=(a)=>{const u=()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296};return{u,n:()=>Math.sqrt(-2*Math.log(u()+1e-300))*Math.cos(2*Math.PI*u()),i:k=>Math.floor(u()*k)}};
const T=f=>{try{return f()}catch(e){return e.message.slice(0,80)}};
const S=JSON.stringify;const out={};const t0=Date.now();let first={};
const cases={
 lmer1:(L,d)=>{const f=L.lmer("y~x+f+(1|g)",d);return[f.fixef,f.theta,f.sigma,f.coefTable,T(()=>L.lmerAnova(f).F)]},
 lmerS:(L,d)=>{const f=L.lmer("y~x*f+(x|g)",d);return[f.fixef,f.theta,f.sigma,f.coefTable.stdError]},
 lmerSr:(L,d)=>{const f=L.lmer("y~x*f+(x|g)",d);return[f.fixef,f.sigma,f.coefTable.stdError].flat().map(v=>+v.toPrecision(5))},
 lmerD:(L,d)=>{const f=L.lmer("y~x+(x||g)",d);return[f.fixef,f.theta,f.sigma]},
 type3:(L,d)=>L.lmerAnova(L.lmer("y~x*f*h+(1|g)",d)).F,
 glmer1:(L,d)=>{const f=L.glmer("b~x+(1|g)",d,{family:"binomial"});return[f.fixef,f.theta,f.coefTable.stdError]},
 glmerS:(L,d)=>{const f=L.glmer("b~x+(x|g)",d,{family:"binomial"});return[f.fixef,f.theta,f.coefTable.stdError]},
 glmerSr:(L,d)=>{const f=L.glmer("b~x+(x|g)",d,{family:"binomial"});return[f.logLik].map(v=>+v.toPrecision(7))},
 coxme1:(L,d)=>{const f=L.coxme("Surv(t,e)~x+(1|g)",d);return[f.coefficients,f.varCorr,f.se,f.loglik]},
 coxmeS:(L,d)=>{const f=L.coxme("Surv(t,e)~x+(1+x|g)",d);return[f.coefficients,f.se,f.loglik].flat().map(v=>+v.toPrecision(5))},
 ci:(L,d)=>L.confintLmer(L.lmer("y~x+(1|g)",d)),
};
for(let s=1;Date.now()-t0<80000;s++){const R=rng(s*101);const d={y:[],x:[],g:[],f:[],h:[],b:[],t:[],e:[]};const G=6+R.i(8);const shift=[0,0,3][s%3];for(let k=0;k<G;k++){const a=R.n(),b=R.n()*.4;for(let j=0;j<6;j++){const x=shift+Math.round(R.n()*100)/100;const eta=a+.5*x+b*x;d.x.push(x);d.g.push("g"+k);d.f.push("abc"[R.i(3)]);d.h.push("pq"[R.i(2)]);d.y.push(eta+R.n());d.b.push(R.u()<1/(1+Math.exp(-eta))?1:0);d.t.push(Math.ceil(-Math.log(1-R.u())*30*Math.exp(-.3*eta)));d.e.push(R.u()<.8?1:0)}}
 for(const [n,f] of Object.entries(cases)){const a=T(()=>f(N,d)),b=T(()=>f(O,d));const o=out[n]??=[0,0];o[0]++;if(S(a)!==S(b)){o[1]++;(first[n]??=[]).push([s,shift,S(a).slice(0,200),S(b).slice(0,200)])}}}
console.log(out);for(const [n,v] of Object.entries(first))v.slice(0,3).forEach(q=>console.log(n,...q));
