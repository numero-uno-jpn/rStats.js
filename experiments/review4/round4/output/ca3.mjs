import {N,M,O,rng,nrm,T} from './c.mjs';
const r=rng(6),n=60;const v=f=>Array.from({length:n},(_, i)=>f(i));
const d={x:v(()=>nrm(r)+3),z:v(()=>nrm(r)+2),c:v(()=>nrm(r)+5),g:v(i=>"abc"[i%3]),b:v(()=>+(r()<.5)),e:v(()=>nrm(r)+4)};
d.y=v(i=>d.x[i]*d.z[i]*.3+d.c[i]*.2+(d.g[i]=="b")+nrm(r));d.w=v(()=>+(r()<.9));
const pr=(L,f,nd)=>{const p=L.predict(f,nd);return Array.isArray(p)?p:p.fit};
const mean=a=>a.reduce((s,v)=>s+v)/a.length;
for(const [p,fs] of [["I(x - z)",["I(x - z)*z","I(x - z)*z + x","x + I(x - z)*z","I(x - z)*z + c","I(x - z)*z + x + c","I(x - z)*z + I(z - x)","I(x - z)*z + I(x^2)","I(x - z)*z + I(z^2)","I(x - z)*z + x:z","I(x - z)*z + x:c + c","I(x - z)*z + I(2*x)","I(x - z)*z + scale(x)","I(x - z)*z + x + offset(x)","I(x - z)*z + x + x:z"]],["I(x - c)",["I(x - c)*z","I(x - c)*z + x","I(x - c)*z + c","I(x - c)*z + c + x","I(x - c)*z + x + c","I(x - c)*z + I(e - c)","I(x - c)*z + I(c - x)","I(x - c)*z + c*z","I(x - c)*z + c*z + x*z"]],["scale(x)",["scale(x)*z","scale(x)*z + x","scale(x)*z + x*z","scale(x)*z + I(x^2)"]],["log(x + 9)",["log(x + 9)*z","log(x + 9)*z + x","log(x + 9)*z + log(x + 9)"]],["I(b == 1)TRUE",["I(b == 1)*z","I(b == 1)*z + b","I(b == 1)*z + b*z","I(b == 1)*z + b*z + g"]]])for(const f0 of fs){
 const f="y ~ "+f0;const fits=[N,M,O].map(L=>L.lm(f,d));
 const out=[N,M,O].map((L,k)=>T(()=>L.simSlopes(fits[k],d,{pred:p,modx:"z",modxValues:[1,2,3]})));
 const g=o=>o.err?"ERR":o.estimate.map(s=>s.toFixed(4)).join(",")+(o.jn?";"+o.jn.bounds.map(s=>s.toFixed(3)):"");
 const vn=p[0]=="I"&&p[2]=="b"?"b":"x";const inner=p=="scale(x)"?(q=>{const s=N.sd(d.x);return q/s}):p[0]=="l"?q=>Math.log(q+9):q=>q;
 const tr=[1,2,3].map(z=>{const at=x=>({x:[x],z:[z],c:[mean(d.c)],e:[mean(d.e)],g:["a"],b:[1],[vn]:[x]});const s=[[0,1],[1,2],[2,3]].slice(0,vn=="b"?1:3).map(([a,b])=>(pr(N,fits[0],at(b))[0]-pr(N,fits[0],at(a))[0])/(inner(b)-inner(a)));return Math.max(...s)-Math.min(...s)<1e-6?s[0].toFixed(4):"varies"}).join(",");
 console.log(f.padEnd(36),p.padEnd(9),out.map(g).join(" | "),"direct",tr,(out[0].err??"").slice(0,130))}
