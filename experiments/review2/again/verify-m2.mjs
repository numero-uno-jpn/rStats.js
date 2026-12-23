import * as m from "../stage1/lib/rstats.mjs";
m.setSeed(4);const n=48,x=[],g=[],W=[],y=[],b=m.rnorm(8).map(v=>v*.4);
for(let i=0;i<n;i++){x.push(i%6/5);g.push("g"+i%8);W.push(i<24?1:100);const k=4*W[i],mu=Math.exp(1+.5*x[i]+b[i%8]);y.push(m.rgamma(1,{shape:k,scale:mu/k})[0])}
const f=m.glmer("y ~ x + (1|g)",{x,g,y},{family:"Gamma",link:"log",weights:W});console.log("sigma",f.sigma);
const c=m.confintGlmer(f,{method:"boot",nsim:60,seed:1});console.log(JSON.stringify(c).slice(0,500));
