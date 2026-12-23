import fs from "node:fs";const L={};for(const k of ["old","mid","new"]){L[k]=await import("../lib/"+k+".mjs");L[k].setWarningHandler?.(()=>{})}
const O=JSON.parse(fs.readFileSync("opts.json"));
let s=71;const u=()=>(s=(s*48271)%2147483647)/2147483647,z=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(6.283185307*u());
const n=24,I=[...Array(n).keys()],x=I.map(z),y=I.map(i=>.5*x[i]+z()),pos=I.map(()=>Math.exp(z())),g=I.map(i=>"ab"[i%2]),g3=I.map(i=>"abc"[i%3]),b=I.map(i=>i%2),cnt=I.map(()=>Math.floor(5*u())),d={x,y,pos,g,g3,b,cnt,id:I.map(i=>Math.floor(i/3))},p01=I.map(()=>u());
const tb=[[12,5],[3,9]],tb3=[[5,3,2],[1,7,4],[2,2,8]],mat=I.map(i=>[x[i],y[i],pos[i]]);const l=L.new;
const pool={x,y,pos,b,g,g3,cnt,p01,tb,tb3,mat,d,n5:5,n05:.5,n20:20,n2:2,list:[x.slice(0,12),y.slice(0,12),pos.slice(0,12)],obj:{a:x.slice(0,12),b:y.slice(0,12)},f1:"y ~ x",f2:"y ~ g",f3:"b ~ x",f4:"y ~ x + (1 | id)",f5:"~ x + g",lm:l.lm("y ~ x + g3",d),glm:l.glm("b ~ x",d,{family:"binomial"}),aov:l.lm("y ~ g3",d),cov:{x,y},sim:[.2,.3,.5]};
const names=Object.keys(pool);const J=v=>{const seen=new Set();try{return JSON.stringify(v,(k,q)=>typeof q==="function"?"fn":typeof q==="number"&&!Number.isFinite(q)?String(q):q)}catch{return "circ"}};
const st={};const run=(f,a)=>{l.setSeed?.(1);try{return ["ok",J(f(...a))]}catch(e){return ["E",e.message]}};
const done=[],none=[];const T0=performance.now();
for(const [fn,vname,p,hasNull,arg,file] of O){const f=l[fn];if(typeof f!=="function")continue;if(performance.now()-T0>50000)break;let found=[];
 const combos=p===0?[[]]:p===1?names.map(a=>[a]):p===2?names.flatMap(a=>names.map(b=>[a,b])):["x","y","b","g","f1","d","mat","lm","n5"].flatMap(a=>["y","d","g","x","lm","g3","p01"].flatMap(b=>["g3","d","x","g","p01"].map(c=>[a,b,c])));
 for(const c of combos){if(found.length>=2)break;const t=performance.now();const a=c.map(k=>pool[k]);const r=run(f,a);if(r[0]==="ok"&&r[1]!==undefined)found.push([c,a,r]);if(performance.now()-t>600)break}
 if(!found.length){none.push(fn);continue}done.push(fn);
 for(const [c,a,r] of found){const nul=run(f,[...a,null]),und=run(f,[...a,undefined]);let k=hasNull||arg?"":"nonull ";if(und[1]!==r[1])console.log("UNDEF",fn,c.join(),und[1]?.slice(0,120));if(nul[1]!==r[1]){k+="NULLDIFF";console.log(k,fn,c.join(),arg??"",(nul[1]??"").slice(0,140))}else k+="nullok";
  for(const bad of [5,"zz",true]){const q=run(f,[...a,bad]);if(q[0]==="ok"){st.badok=(st.badok||0)+1;console.log("BAD ACCEPTED",fn,c.join(),J(bad),q[1]===r[1]?"same":"differs")}}
  if(p===1){const v=a[0];const direct=r[1];const m=(()=>{l.setSeed?.(1);try{return J([v].map(f)[0])}catch(e){return "E "+e.message}})();const obj=(()=>{try{let o;l.setSeed?.(1);new Set([v]).forEach((q,w,e)=>{o=f(q,w,e)});return J(o)}catch(e){return "E "+e.message}})();const fr=(()=>{try{l.setSeed?.(1);return J(Array.from([v],f)[0])}catch(e){return "E "+e.message}})();const om=(()=>{try{l.setSeed?.(1);return J([L.old[fn](v,0,[v])][0])}catch(e){return "E "+e.message}})();
   if(m!==direct)console.log("MAP",fn,c.join(),String(m).slice(0,130),"old:",String(om).slice(0,60));if(obj!==direct&&!String(obj).startsWith("E"))console.log("SET",fn,c.join(),String(obj).slice(0,130),"direct",direct.slice(0,80));if(fr!==direct&&!String(fr).startsWith("E"))console.log("FROM",fn,c.join(),String(fr).slice(0,130))}
  st[k]=(st[k]||0)+1}}
console.log(st,"tested",done.length,"none",none.length,none.join(" ").slice(0,3500));
