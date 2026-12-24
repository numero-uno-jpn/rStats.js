const N=await import("../lib/new.mjs"),O=await import("../lib/old.mjs");N.setWarningHandler?.(()=>{});O.setWarningHandler?.(()=>{});
const a=[3,5,1,9,4.5,7],b=[2,8,6,1,3.3,9],Mx=[[3,5],[7,9],[2,4]];
const out={};const J=v=>{try{return JSON.stringify(v)?.slice(0,3000)}catch{return String(v)}};
const inputs={vec:a,mat:Mx,num:0.7,int:4,ta:Float64Array.from(a)};
let tested=0;const rep=[];
for(const [name,f] of Object.entries(N)){if(typeof f!=="function"||/^set|Seed|Warning|^RNG/.test(name)||/^[A-Z]/.test(name)&&name!=="Conj")continue;
 for(const [k,v] of Object.entries(inputs)){const run=(g)=>{try{N.setSeed(1);return J(g())}catch(e){return "ERR "+e.message.slice(0,150)}};
  const plain=run(()=>f(v));const forms={map:()=>[v].map(f)[0],from:()=>Array.from([v],f)[0],arrFE:()=>{let r;[v].forEach((...z)=>{r=f(...z)});return r},setFE:()=>{let r;new Set([v]).forEach((...z)=>{r=f(...z)});return r},mapFE:()=>{let r;new Map([["k",v]]).forEach((...z)=>{r=f(...z)});return r},undef:()=>f(v,undefined),nul:()=>f(v,null),empty:()=>f(v,{}),frozen:()=>f(v,Object.freeze({}))};
  for(const [fn,g] of Object.entries(forms)){tested++;const r=run(g);if(r===plain)continue;
   const pe=plain?.startsWith("ERR"),re=r?.startsWith("ERR");let cls;if(pe&&re)continue;if(pe&&!re)cls="VALUE where f(x) errs";else if(!pe&&re)cls="ERR where f(x) works";else cls="DIFFERENT value";
   // the same in old?
   (out[fn+" "+cls]??=[]).push(name+"/"+k)}}}
console.log("tested",tested);for(const k in out)console.log(k,out[k].length,out[k].slice(0,60).join(" "));
