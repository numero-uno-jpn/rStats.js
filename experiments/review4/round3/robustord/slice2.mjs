import {N,O,rng,run} from "./h.mjs";let w=0;
for(let s=1;s<40;s++){const r=rng(s),n=120,X=Array.from({length:n},()=>r.int(0,20)),z=X.map(()=>r.z());const y=X.map((v,i)=>{const u=r.u();return "L"+(1+[0,1.3].filter(c=>.3*v-.012*v*v+.4*z[i]+Math.log(u/(1-u))>c).length)});
for(const o0 of [0,1990,45000]){const x=X.map(v=>v+o0);
// fitted eta from centred model
const C=N.clm("y ~ x + I(x^2)",{y,x:X.map(v=>v-10)},{});const [t1,t2,b1,b2]=C.coefficients;const F=N.clm("y ~ x + I(x^2)",{y,x},{});const q=N.clmSlice(F,{parm:"I(x^2)",grid:9});if(s==1&&o0==0)console.log(JSON.stringify(q).slice(0,500));const S=q.slices[0];const bh=F.coefficients[3];
const L=d=>X.reduce((a,v,i)=>{const e=b1*(v-10)+b2*(v-10)**2+d*(v+o0)**2;const p1=1/(1+Math.exp(-(t1-e))),p2=1/(1+Math.exp(-(t2-e)));const k=y[i];return a+Math.log(k=="L1"?p1:k=="L2"?p2-p1:1-p2)},0);const L0=L(0);
const par=S.value,vals=S.logLik;let e=0;if(par)par.forEach((b,i)=>{const t=L(b-bh);const e1=Math.min(Math.abs(vals[i]-t),Math.abs(vals[i]-(t-L0)),Math.abs(vals[i]+(t-L0)));e=Math.max(e,e1)});if(e>1e-3)console.log(s,o0,e);w=Math.max(w,e)}}console.log("max err",w)
