// clm with a scale formula: does the fit depend on the order of the rows? LIB=<bundle> node clm-row-order.mjs <seconds> <first index> [ids]
import { caseOf, makeCase, scripts } from "/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/src/cases.mjs";const R=await import(process.env.LIB);R.setWarningHandler?.(()=>{});
const [secs,first,...ids]=process.argv.slice(2);let s=+first%99991+3;const u=()=>(s=(s*1103515245+12345)%2147483648)/2147483648;let n=0,bad=0,low=0;
const one=(c,show)=>{if(c.args.kind!=="clmFlexible")return;const js=scripts(c).js,m=js.match(/const fit = (R\.clm\(.*\));/);if(!m||!/scale/.test(m[1]))return;const g=new Function("R","d","return "+m[1]);const ll=[];
 const d=c.frames.d;for(let t=0;t<(show?30:6);t++){const o=d.y.map((_,i)=>i);if(t)o.sort(()=>u()-.5);try{const f=g(R,Object.fromEntries(Object.entries(d).map(([k,a])=>[k,o.map(i=>a[i])])));ll.push(f.convergence.code===0?f.logLik:NaN)}catch{return}}
 n++;const ok=ll.filter(Number.isFinite);if(ok.length&&Math.max(...ok)-Math.min(...ok)>1e-5){bad++;console.log(c.id,m[1].slice(0,90),"n",d.y.length,[...new Set(ll.map(v=>v.toFixed(4)))].join())}
 if(show)console.log(c.id,[...new Set(ll.map(v=>v.toFixed(4)))].join())};
for(const id of ids)one(caseOf(id),true);for(let i=0,end=Date.now()+secs*1000;Date.now()<end;i++)one(makeCase("given",+first+i,i%2===0),false);console.log("cases",n,"depend on the order",bad);
