import {N,O,rng,T} from "./h.mjs";
// Gamma inverse: fits against start grid; and units of y, x
let c={n:0,errN:0,errO:0,low:0,unit:0};const ex=[];const t0=Date.now();
for(let s=1;Date.now()-t0<45000;s++){const R=rng(s*311);const d={y:[],x:[],g:[],w:[]};const G=5+R.i(6);for(let k=0;k<G;k++){const a=R.n()*.35;for(let j=0;j<4+R.i(4);j++){const x=R.u();d.x.push(x);d.g.push("g"+k);d.w.push([0,1,2][R.i(3)]);const m=1/Math.max(.15,1+a+.5*x);let y=0;for(let q=0;q<4;q++)y-=Math.log(R.u());d.y.push(m*y/4)}}
 const form=["y~x+(1|g)","y~x+(x|g)"][s%2];const o={family:"Gamma"};if(s%3===0)o.weights="w";const a=T(()=>N.glmer(form,d,o)),b=T(()=>O.glmer(form,d,o));c.n++;if(a.err)c.errN++;if(b.err)c.errO++;
 if(a.err&&!b.err)ex.push(["newerr",s,a.err]);if(!a.err&&!b.err&&a.logLik<b.logLik-1e-6)ex.push(["lower",s,a.logLik,b.logLik]);
 let best=a.err?-Infinity:a.logLik;for(const th of [.05,.2,.5,1.5]){const r=T(()=>N.glmer(form,d,{...o,start:{theta:s%2?[th,0,th]:[th]}}));if(!r.err&&r.logLik>best+1e-4){c.low++;ex.push(["better start",s,form,th,a.err??a.logLik,r.logLik,a.theta?.map(v=>+v.toFixed(3)),r.theta.map(v=>+v.toFixed(3))]);best=r.logLik}}
 if(s%2){const r=T(()=>N.glmer(form,{...d,x:d.x.map(v=>v*365)},o));if((r.err?NaN:r.logLik)!==(a.err?NaN:a.logLik)&&!(Math.abs(r.logLik-a.logLik)<1e-5)&&!(r.err&&a.err)){c.unit++;ex.push(["unit",s,a.err??a.logLik,r.err??r.logLik])}}}
console.log(c);ex.slice(0,20).forEach(v=>console.log(JSON.stringify(v)));
// identity link weight 0
const R=rng(3);const e={y:[],x:[],g:[],w:[]};for(let k=0;k<6;k++)for(let j=0;j<8;j++){const x=R.u();e.x.push(x);e.g.push("g"+k);e.w.push(5);let q=0;for(let i=0;i<5;i++)q+=+(R.u()<.3+.2*x+.03*k);e.y.push(q/5)}
const f0=N.glmer("y~x+(1|g)",e,{family:"binomial",link:"identity",weights:"w"});for(const L of [N,O]){const r=T(()=>L.glmer("y~x+(1|g)",{x:[...e.x,9],y:[...e.y,.5],g:[...e.g,"g1"],w:[...e.w,0]},{family:"binomial",link:"identity",weights:"w"}));console.log(r.err??[r.logLik,r.BIC,r.deviance,r.fixef,T(()=>JSON.stringify(N.glmerSummary(r)).slice(0,300))],f0.logLik,f0.BIC,f0.deviance,f0.fixef)}
