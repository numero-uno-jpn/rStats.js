import {N,O,M,rng,nor} from "./u.mjs";
for(const n of [300,1000,3000])for(const [k,g] of [['unif',r=>r()*10],['lnorm2',r=>Math.exp(2*nor(r))],['spike70',r=>r()<.7?5:r()*10],['out',r=>r()<.02?100+10*r():nor(r)],['int',r=>Math.floor(r()*30)]]){if(n===3000&&process.argv[2]!==k&&!(process.argv[2]===undefined))continue;if(n===3000&&process.argv[2]===undefined)continue;if(n<3000&&process.argv[2])continue;
 const r=rng(n);const x=Array.from({length:n},()=>g(r)),y=x.map(v=>Math.sin(v)+nor(r));const t=(f)=>{const a=performance.now();f();return(performance.now()-a).toFixed(0)};
 console.log(n,k,'loess',...[N,M,O].map(L=>t(()=>L.loess(x,y))),'smooth',...[N,O].map(L=>t(()=>L.loessSmooth(x,y))),'stat none',...[N,O].map(L=>t(()=>L.loess(x,y,{statistics:'none'}))))}
