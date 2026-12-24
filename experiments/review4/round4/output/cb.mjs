import {N,M,O,rng,nrm,T} from './c.mjs';
import fs from 'fs';
const src=fs.readdirSync('../lib/src/htest').filter(f=>f.endsWith('.ts'));const names=new Set();for(const f of src){const t=fs.readFileSync('../lib/src/htest/'+f,'utf8');for(const m of t.matchAll(/^export function (\w+)/gm))names.add(m[1])}
const r=rng(1);const v=(n,f=()=>nrm(r)+5)=>Array.from({length:n},f);
const kinds={vec:[v(12),v(15),v(20)],pos:[v(12,()=>-Math.log(r())),v(15,()=>-Math.log(r())),v(20,()=>r())],int:[v(12,()=>Math.floor(r()*9)),v(10,()=>Math.floor(r()*9)),v(16,()=>Math.floor(r()*9))],mat:[0,1,2].map(()=>v(8,()=>v(4))),tab:[0,1,2].map(()=>v(3,()=>v(3,()=>1+Math.floor(r()*9)))),tab2:[0,1,2].map(()=>v(2,()=>v(2,()=>1+Math.floor(r()*9)))),num:[3,4,7],prob:[.2,.4,.7],bin:[v(12,(_, i)=>i%2),v(14,()=>+(r()<.5)),v(14,()=>+(r()<.4))]};
const S=o=>JSON.stringify(o,(k,q)=>k==="dataName"?undefined:typeof q=="number"&&!Number.isFinite(q)?String(q):q);
const only=process.argv[2]?new Set(process.argv[2].split(",")):null;const T0=Date.now();const bad={};let ok=0,tested=0;
for(const nm of [...names].sort()){if(typeof N[nm]!="function"||(only&&!only.has(nm)))continue;if(process.argv[3]?.split(",").includes(nm))continue;if(Date.now()-T0>50000){console.log("STOP at",nm);break}const t1=Date.now();fs.writeFileSync("cb.now",nm);for(const [k,items] of Object.entries(kinds)){
 const fresh=(L)=>{L.setSeed?.(1);return items.map(x=>{return T(()=>L[nm](x))})};
 const base=[];for(const x of items){N.setSeed(1);base.push(S(T(()=>N[nm](x))))}
 if(base.every(b=>b&&b.startsWith('{"err"')))continue;tested++;
 const forms={map:L=>{const o=[];items.forEach((x,i,a)=>{L.setSeed(1);o.push(T(()=>L[nm](x,i,a)))});return o},mapEach:L=>{const o=[];new Map([["a",items[0]],["b",items[1]],["c",items[2]]]).forEach((x,i,a)=>{L.setSeed(1);o.push(T(()=>L[nm](x,i,a)))});return o},setEach:L=>{const o=[];new Set(items).forEach((x,i,a)=>{L.setSeed(1);o.push(T(()=>L[nm](x,i,a)))});return o},mapNumKey:L=>{const o=[];new Map([[1,items[0]],[2,items[1]],[3,items[2]]]).forEach((x,i,a)=>{L.setSeed(1);o.push(T(()=>L[nm](x,i,a)))});return o}};
 for(const [fn,f] of Object.entries(forms)){const n=f(N).map(S),o=typeof O[nm]=="function"?f(O).map(S):[];const mm=f(M).map(S);
  n.forEach((s,i)=>{if(s===base[i]){ok++;return}const oldok=o[i]!==undefined&&!o[i].startsWith('{"err"');const isErr=s?.startsWith('{"err"');const key=`${fn} ${isErr?"ERR":"WRONG"} old:${o[i]===undefined?"none":oldok?(o[i]===s?"same":"ok"):"err"}`;(bad[key]??={})[nm+"/"+k]??=[s?.slice(0,110),mm[i]===s?"mid same":"mid "+mm[i]?.slice(0,60)]})}
}}
console.log(tested,ok);for(const k in bad){console.log("==",k,Object.keys(bad[k]).length);for(const f in bad[k])console.log("  ",f,...bad[k][f])}
