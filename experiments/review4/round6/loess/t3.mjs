import {N,O,M,rng,nor} from "./u.mjs";
const G={unif:r=>r()*10,exp:r=>-Math.log(1-r())*5,lnorm:r=>Math.exp(nor(r)),lnorm2:r=>Math.exp(2*nor(r)),spike70:r=>r()<.7?5:r()*10};const k=process.argv[2],n=3000,r=rng(n),x=Array.from({length:n},()=>G[k](r)),y=x.map(v=>Math.sin(v)+nor(r));const t=f=>{const a=performance.now();f();return((performance.now()-a)/1000).toFixed(1)};
for(const m of process.argv.slice(3))console.log(n,k,m,...(m==='loess'?[N,O].map(L=>t(()=>L.loess(x,y))):m==='smooth'?[N,O].map(L=>t(()=>L.loessSmooth(x,y))):[N,O].map(L=>t(()=>L.loess(x,y,{statistics:'none'})))));
