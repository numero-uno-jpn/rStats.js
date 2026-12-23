import {L,N,js,t,u,z,seed} from "./common.mjs";
seed(3);let n0=0,d=0,sh=0;
for(let i=0;i<4000;i++){const n=8+Math.floor(u()*30),x=Array.from({length:n},()=>Math.round(20+6*z())),r=1+Math.floor(u()*1);const a=N.ckmeans(x),b=N.ckmeans(x.map(v=>v/10));n0++;if(a.centers.length!==b.centers.length){d++;if(sh++<2)console.log(js(x),"units 1:",a.centers.length,"clusters; /10:",b.centers.length)}}
console.log("whole numbers against tenths, default k: other number of clusters in",d,"of",n0);
const x=[21,21,21,27,14,15,30,25];for(const [k,m]of Object.entries(L)){console.log(k,js(m.ckmeans(x.map(v=>v/10)).bic.map(b=>+(b.bic-2*x.length*Math.log(10)).toFixed(2))),js(m.ckmeans(x).bic.map(b=>+b.bic.toFixed(2))))}
