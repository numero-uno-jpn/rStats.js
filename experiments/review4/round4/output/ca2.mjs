import {N,M,O,rng,nrm,T} from './c.mjs';
const r=rng(6),n=60;const v=f=>Array.from({length:n},(_, i)=>f(i));
const d={x:v(()=>nrm(r)+3),z:v(()=>nrm(r)+2),c:v(()=>nrm(r)+5),g:v(i=>"abc"[i%3]),b:v(()=>+(r()<.5)),e:v(()=>nrm(r)+4)};
d.y=v(i=>d.x[i]*d.z[i]*.3+d.c[i]*.2+(d.g[i]=="b")+nrm(r));
const pr=(L,f,nd)=>{const p=L.predict(f,nd);return Array.isArray(p)?p:p.fit};
const mean=a=>a.reduce((s,v)=>s+v)/a.length;
const F=["y ~ x*z","y ~ x*z + c","y ~ x*z + g","y ~ x*z*c","y ~ x*z*g","y ~ x*z + x:c + c","y ~ x*z + I(x*c) + c","y ~ x*z + I(z^2)","y ~ x*z + I(z^2) + x:I(z^2)","y ~ x*z + I(x*z^2)","y ~ x*z + I(x^2)","y ~ x*z + log(c)","y ~ x*z + x:log(c)","y ~ x*z + I(c - x)","y ~ x*z + I(c - x) + c","y ~ x*z + c + I(c - x)","y ~ I(x-z)*z","y ~ I(x-z)*z + x","y ~ x + I(x-z)*z","y ~ z + x + I(x-z):z + I(x-z)","y ~ I(x-c)*z + c","y ~ I(x-c)*z + x","y ~ I(x-c)*z + c + x","y ~ c + x + I(x-c)*z","y ~ I(x-c)*z + I(c-x)","y ~ I(x-c)*z","y ~ I(x-c)*z + I(e-c)","y ~ I(x-c)*z + I(e-c) + c","y ~ I(x-c)*z + I(x*2)","y ~ scale(x)*z","y ~ log(x+9)*z + c","y ~ scale(x)*z + x","y ~ x + scale(x)*z","y ~ log(x+9)*z + x","y ~ x*z + scale(x)","y ~ factor(b)*z","y ~ factor(b)*z + b","y ~ b + factor(b)*z","y ~ b*z","y ~ g*z","y ~ x*z + offset(c)","y ~ x*scale(z) + x:z","y ~ x*z + x:b + b","y ~ x*z + x:g + g"];
for(const f of F){for(const rob of [false]){
 const fits=[N,M,O].map(L=>L.lm(f,d));const cn=fits[0].coefNames;const pred=cn.includes("x")&&!/I\(x-|scale\(x\)\*|log\(x|/.exec(f)?.[0]?"x":cn.find(s=>/^(I\(x-|scale\(x|log\(x|factor\(b\)|gb|b$|x$)/.test(s)&&!s.includes(":"));
 for(const p of new Set([pred,...(cn.includes("x")?["x"]:[])])){if(!p)continue;
 const out=[N,M,O].map((L,k)=>T(()=>L.simSlopes(fits[k],d,{pred:p,modx:"z",modxValues:[1,2,3],johnsonNeyman:false})));
 const g=o=>o.err?"ERR":o.estimate.map(s=>s.toFixed(4)).join(",");
 // direct: change x with z, c.. held at mean, g ref
 let tr="";if(p=="x"||/^I\(x|^b$|factor\(b/.test(p)){const vn=/b/.test(p)?"b":"x";tr=[1,2,3].map(z=>{const at=(x)=>({x:[x],z:[z],c:[mean(d.c)],e:[mean(d.e)],g:["a"],b:[mean(d.b)],[vn]:[x]});const s=[[0,1],[1,0],[2,3]].slice(0,vn=="b"?1:3).map(([a,b])=>(pr(N,fits[0],at(b))[0]-pr(N,fits[0],at(a))[0])/(b-a));return Math.max(...s)-Math.min(...s)<1e-6?s[0].toFixed(4):"varies"}).join(",")}
 console.log(f.padEnd(36),p.padEnd(9),out.map(g).join(" | "),"direct",tr,(out[0].err??"").slice(0,110))}
}}
