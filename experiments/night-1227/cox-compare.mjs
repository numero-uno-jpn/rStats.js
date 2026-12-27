// old against new on random survival data: the same bits except where a column is constant in every risk set
import * as A from "../n5/fixed.mjs"; import * as B from "../n6/fixed.mjs";
const K={};const look=(a,b,z)=>{const k=(q)=>{K[q]=(K[q]??0)+1};if(typeof a==="string"||typeof b==="string")return k("error "+String(typeof a==="string"?a:"")+"|"+String(typeof b==="string"?b:""));
 let worst=0;const all=z.every(v=>v);if(all)k("every column silent");const oldFit=z.some((q,j)=>q&&!Number.isNaN(a.coefficients[j]));if(oldFit)k("old gave a coefficient");
 z.forEach((q,j)=>{if(!q){const c=a.coefficients[j],d=b.coefficients[j],e=a.se[j],f=b.se[j];if(Number.isNaN(c)!==Number.isNaN(d))k("NaN elsewhere");else if(!Number.isNaN(c)&&Math.abs(c)<20){const g=Math.max(Math.abs(c-d)/(Math.abs(d)+1e-3),Math.abs(e-f)/(f+1e-300));K.worst=Math.max(K.worst??0,g);if(g>1e-6)k("other coefficient moved");}}});
 for(const q in a)if(JSON.stringify(a[q])!==JSON.stringify(b[q]))k("field "+q)};let u=7;const r=()=>(u=(Math.imul(u,1664525)+1013904223)>>>0)/2**32;let n=0,diff=0,na=0,brute=0;const T=Date.now();
while(Date.now()-T<15000){const N=3+Math.floor(r()*(r()<.6?6:30)),ss=r()<.4,st=r()<.5,p=1+Math.floor(r()*3);
 const time=Array.from({length:N},()=>1+Math.floor(r()*12)),start=time.map(t=>t-1-Math.floor(r()*5)),status=time.map(()=>+(r()<.6)),strata=time.map(()=>Math.floor(r()*4));
 const x=time.map((_,i)=>Array.from({length:p},()=>r()<.7?(Math.floor(r()*2)+strata[i])/10:Math.round(r()*30)/10));
 const o={...(ss?{start}:{}),...(st?{strata}:{}),ties:["efron","breslow"][+(r()<.5)]};const go=(R)=>{try{return R.coxph(time,status,x,o)}catch(e){return String(e)}};const a=go(A),b=go(B);n++;
 const s=(v)=>JSON.stringify(v,(k,q)=>typeof q==="number"&&!Number.isFinite(q)?String(q):q);
 const silent=Array.from({length:p},(_,j)=>status.every((e,i)=>!e||new Set(time.flatMap((t,k)=>(!st||strata[k]===strata[i])&&t>=time[i]&&(!ss||start[k]<time[i])?[x[k][j]]:[])).size<=1));
 if(typeof b!=="string"&&status.some(v=>v)&&silent.some((q,j)=>q&&!Number.isNaN(b.coefficients[j])))brute++;
 if(silent.some(v=>v))na++;
 if(s(a)!==s(b)){if(silent.some(v=>v)){diff++;look(a,b,silent);}else{console.log("DIFFERENT",s({time,start,status,strata,x,o}).slice(0,500));break}}}
console.log({n,withSilent:na,changed:diff,silentButFitted:brute});
console.log(K);
