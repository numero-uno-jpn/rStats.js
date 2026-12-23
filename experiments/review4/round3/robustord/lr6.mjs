import {N,M,O,rng,run} from "./h.mjs";
const r=rng(306),n=r.int(60,150);const X=Array.from({length:n},()=>r.int(0,30)/10),z=X.map(()=>r.z()),g=X.map(()=>r.pick(["a","b","c"])),h=X.map(()=>r.pick(["u","v"])),w=X.map(()=>r.pick([1,2,3]));
const y=X.map((v,i)=>{const u=r.u();const e=1.5*v-.35*v*v+.4*z[i]*v+(g[i]=="b"?.5:0)+(h[i]=="v"?1:.7)*Math.log(u/(1-u));return "L"+(1+[0,1.3,2.5].filter(c=>e>c).length)});
// centred: x=o0+u*X ; gb_R = gb' - xgb*o0 where eta: gb_R*G + s*x*G = (gb_R+s*o0)G + s*u*X*G. fix gb_R=b : slope s'=s*u; (b + s'*o0/u)G + s' X G = b*G + s'*(o0/u+X)G -> one column with offset b*G
const G=g.map(v=>+(v=="b")),C=g.map(v=>+(v=="c")),XC=C.map((c,i)=>c*X[i]),q=1.7e9/86400,X2=X.map(v=>v*v);
const F=N.clm("y ~ g * x + I(x^2)",{y,x:X,g},{link:"probit"});for(const b of [-21234.609220347906,-638.1893944935105,-20679.54,-183.83]){const d={y,X,X2,C,XC,V:G.map((v,i)=>v*(1+X[i]/q)),o:G.map(v=>v*b)};
// b*G + s'(q+X)G = b G + s'' (1+X/q) G ; with s''=-b+delta : offset b*(G - V)= -b*X/q*G
d.o=G.map((v,i)=>-b*v*X[i]/q);console.log(b,2*(F.logLik-N.clm("y ~ X + X2 + C + XC + V + offset(o)",d,{link:"probit"}).logLik))}
