// lmer with (x | g): the criterion for x + c and u * x against the lowest found; node lmer-origins.mjs FROM TO [big]
import {N,O} from './h.mjs';
const rng=s=>{let a=s;const u=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};return{u,n:()=>Math.sqrt(-2*Math.log(1-u()))*Math.cos(2*Math.PI*u()),i:k=>Math.floor(u()*k)}};
export function gen(s,big){const R=rng(s);const G=big?10+R.i(20):4+R.i(8);const m=big?5+R.i(6):3+R.i(6);const y=[],x=[],g=[],f=[],z=[];
 const s0=R.u()*3,s1=R.u()*1.5,sx=2;
 for(let k=0;k<G;k++){const a=R.n()*s0,b=R.n()*s1;const mk=Math.max(2,m-R.i(3));for(let j=0;j<mk;j++){const xx=Math.round((R.n()*sx)*16)/16;x.push(xx);g.push("g"+k);f.push("abc"[(j+k)%3]);z.push(R.n());y.push(1+.5*xx+a+b*xx+R.n())}}return{y,x,g,f,z}}
const [,,from,to,big]=process.argv;const out={N:{bad:[],err:0,ms:0},O:{bad:[],err:0,ms:0}};let moved=0,same=0,total=0;
for(let s=+from;s<=+to;s++){const d=gen(s,big);const form=["y ~ x + (x | g)","y ~ x * f + (x | g)","y ~ x + z + (x | g)","y ~ f + z + x + (x | g)"][s%4];
 const v={};for(const [k,L] of [['O',O],['N',N]]){const t=performance.now();v[k]=[[0,1],[20,1],[50,1],[100,1],[400,1],[900,1],[2000,1],[0,30],[50,.01]].map(([c,u])=>{try{const r=L.lmer(form,{...d,x:d.x.map(e=>(e+c)*u)},{REML:s%2===0});const p=r.fixefNames.filter(n=>n.startsWith('x')).length;return (s%2?r.deviance:r.REMLcrit-2*p*Math.log(u))}catch(e){return -Infinity}});out[k].ms+=performance.now()-t}
 const low=Math.min(...v.O,...v.N);total++;for(const k of ['O','N']){const b=v[k].filter(e=>e>low+1e-5&&!(e===low)).length;if(b)out[k].bad.push(s+':'+b);out[k].err+=v[k].filter(e=>e===-Infinity).length}
 if(Math.abs(v.O[0]-v.N[0])<1e-9||v.O[0]===v.N[0])same++;else moved++}
console.log(total,'data sets, 9 coordinates each; at x as given same',same,'moved',moved);for(const k in out)console.log(k==='O'?'before':'after',out[k].bad.length,'data sets above the lowest:',out[k].bad.slice(0,25).join(' '),'errors',out[k].err,'time',out[k].ms.toFixed(0)+'ms');
