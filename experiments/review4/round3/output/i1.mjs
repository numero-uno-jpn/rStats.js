import {L,N,O,M,js,t,u,z,short,seed} from "./common.mjs";
// callbacks: every exported function f with a single numeric array argument
const rows=[[1,2,3,4,7],[2,5,3,9,1],[4,4,8,1,NaN]],obj={a:[1,2,3,4,7],b:[2,5,3,9,1]};const mp=new Map(Object.entries(obj)),mp1=new Map([[1,[1,2,3,4,7]],[true,[2,5,3,9,1]]]);
const typed=rows.map(r=>Float64Array.from(r));const st={};const list={};
const skip=/^(setSeed|setWarningHandler|RNGkind|set[A-Z])/;
const mapValues=(o,f)=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,f(v,k,o)]));
const cb={"arr.map":f=>rows.map(f),"typedrows.map":f=>typed.map(f),"mapValues":f=>mapValues(obj,f),"Map.forEach":f=>{const o=[];mp.forEach((v,k,m)=>o.push(f(v,k,m)));return o},"Map keys 1,true":f=>{const o=[];mp1.forEach((v,k,m)=>o.push(f(v,k,m)));return o},"nums.map":f=>[1,NaN,3].map(f),"Float64Array.map":f=>[...Float64Array.from([1,NaN,3]).map(f)],"Set.forEach":f=>{const o=[];new Set(rows).forEach((v,k,s)=>o.push(f(v,k,s)));return o}};
const one={"arr.map":f=>rows.map(v=>f(v)),"typedrows.map":f=>typed.map(v=>f(v)),"mapValues":f=>mapValues(obj,v=>f(v)),"Map.forEach":f=>[...mp.values()].map(v=>f(v)),"Map keys 1,true":f=>[...mp1.values()].map(v=>f(v)),"nums.map":f=>[1,NaN,3].map(v=>f(v)),"Float64Array.map":f=>[...Float64Array.from([1,NaN,3]).map(v=>f(v))],"Set.forEach":f=>rows.map(v=>f(v))};
for(const [name,fn] of Object.entries(N)){if(typeof fn!=="function"||skip.test(name)||/^class/.test(Function.prototype.toString.call(fn)))continue;
 for(const [c,run] of Object.entries(cb)){const seedIt=()=>N.setSeed(1);seedIt();const b=t(()=>js(one[c](fn)));if(b===undefined||String(b).startsWith("ERR"))continue;seedIt();const a=t(()=>js(run(fn)));if(a!==b){const fo=O[name];let oo="n/a";if(fo){O.setSeed(1);oo=t(()=>js(run(fo)));}const mm=M[name]?(M.setSeed(1),t(()=>js(run(M[name])))):"n/a";const cls=(a.startsWith("ERR")?"ERR":"other")+" / mid "+(mm===b?"ok":mm.startsWith("ERR")?"ERR":"other")+" / old "+(oo===b?"ok":String(oo).startsWith("ERR")?"ERR":"other");(list[c+" new "+cls]??=[]).push(name);}else st[c]=(st[c]??0)+1}}
console.log(st);for(const [k,v]of Object.entries(list))console.log("\n"+k,v.length,v.slice(0,45).join(" "));
