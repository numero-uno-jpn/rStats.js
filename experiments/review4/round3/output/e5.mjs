import {L,N,O,M,js,t,u,z,short,seed} from "./common.mjs";
import {crossings} from "./e2lib.mjs";
seed(8);let shown=0;
for(let i=0;i<400&&shown<3;i++){const n=52+Math.floor(u()*8),k=Math.exp(z()*.3);const x=Array.from({length:n},()=>k*(5+Math.abs(z())*.5)),y=Array.from({length:n},()=>5+Math.abs(z())*.5);const E=crossings(x,y);const r=N.ansariTest(x,y,{confInt:true});const e=r.estimate;
 if(E.out.length&&!E.out.some(([a,b])=>e>=a-2e-4&&e<=b+2e-4)){shown++;const q=[];for(let j=1;j<20;j++){const s=E.lo+(E.hi-E.lo)*j/20;q.push((N.ansariTest(x.map(v=>v/s),y).statistic.AB??N.ansariTest(x.map(v=>v/s),y).statistic)-n*(2*n+2)/4)}console.log(js(q),js(E.out),E.lo,E.hi)}}
