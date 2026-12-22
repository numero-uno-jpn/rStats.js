// tTest, tTOST, cohensD, hedgesG, glassDelta, icc: digest of every field on many inputs. node bitgen.mjs <bundle> <out>
import {writeFileSync} from "node:fs"; import {pathToFileURL} from "node:url";
const m=await import(pathToFileURL(process.argv[2]).href);
let s=12345; const u=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return (s+.5)/2**32}; const g=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(6.283185307179586*u());
const out=[]; const enc=(k,v)=>typeof v==="number"?(Object.is(v,-0)?"-0":String(v)):v;
const run=(n,f)=>{let r;try{r=JSON.stringify(f(),enc)}catch(e){r="E:"+e.constructor.name+":"+e.message}out.push(n+" "+r)};
const scales=[1,1,1,3.7,1e8,1e-8,2**300,2**-300,2**900,2**-900,2**1010,2**-1040,2**-1070,1e300,1e-310];
for(let i=0;i<6000;i++){const sc=scales[i%scales.length],sy=i%7===0?scales[(i*5)%scales.length]:sc,n=1+Math.floor(u()*(i%50===0?400:14)),n2=i%3?n:1+Math.floor(u()*14);
const off=[0,0,5,1e6,-1e10][Math.floor(u()*5)],rd=u()<.3;const mk=(n,c,d)=>Array.from({length:n},()=>{let v=g()+off+d;if(rd)v=Math.round(v*2)/2;return u()<.01?NaN:u()<.002?Infinity:v*c});
const x=mk(n,sc,0),y=mk(n2,sy,.4),mu=[0,0,.5*sc,-3*sc,NaN][Math.floor(u()*4.05)];if(i%97===0)x.fill(x[0]);if(i%101===0)y.fill(x[0]);
const o={mu,alternative:["two.sided","less","greater"][i%3],confLevel:i%5?0.95:0.9};
run(i+"t1",()=>m.tTest(x,o));run(i+"tw",()=>m.tTest(x,y,o));run(i+"tv",()=>m.tTest(x,y,{...o,varEqual:true}));run(i+"tp",()=>m.tTest(x,y,{...o,paired:true}));
if(i%4===0){const e={eqb:sc*.8,mu,smdCi:["nct","goulet","t","z"][Math.floor(i/4)%4]};
run(i+"o1",()=>m.tTOST(x,undefined,e));run(i+"ow",()=>m.tTOST(x,y,e));run(i+"ov",()=>m.tTOST(x,y,{...e,varEqual:true}));run(i+"op",()=>m.tTOST(x,y,{...e,paired:true}))
run(i+"c1",()=>m.cohensD(x,{mu}));run(i+"cp",()=>m.hedgesG(x,y,{paired:true,mu}));run(i+"cw",()=>m.cohensD(x,y,{pooledSd:false}))}
if(i%5===0){const k=2+i%4,R=Array.from({length:Math.max(2,Math.min(n,12))},()=>mk(k,sc,0).map(v=>v+g()*sc));for(const model of["oneway","twoway"])for(const type of["consistency","agreement"])run(i+"i"+model+type,()=>m.icc(R,{model,type}))}}
writeFileSync(process.argv[3],out.join("\n")); console.log(out.length,"errors",out.filter(l=>/^\S+ E:/.test(l)).length,[...new Set(out.filter(l=>/^\S+ E:/.test(l)).map(l=>l.replace(/^\S+ /,"")))].slice(0,20).join(" | "));
