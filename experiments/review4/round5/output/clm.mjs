const L={};for(const k of ["old","mid","new"]){L[k]=await import("../lib/"+k+".mjs");L[k].setWarningHandler?.(()=>{})}
let s=+process.argv[2]||3;const u=()=>(s=(s*48271)%2147483647)/2147483647,z=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(6.283185307*u()),pick=a=>a[Math.floor(u()*a.length)];
const T=Date.now();const c={};const ex=[];
while(Date.now()-T<50000){const n=pick([12,20,40,80]),K=pick([3,4,5]);const d={y:[],x:[],w:[],g:[]};const b=pick([0,1,3]);for(let i=0;i<n;i++){const x=pick([z(),Math.round(3*u())]),g=pick(["a","b"]);d.x.push(x);d.g.push(g);d.w.push(z());d.y.push(Math.max(1,Math.min(K,Math.round(K/2+b*x*.7+(g==="b"?1:0)+z()))))}
 const lev=[...new Set(d.y)].sort();const o=pick([{},{},{scale:"~ g"},{scale:"~ x"},{nominal:"~ g"},{scale:"~ g",nominal:"~ g"}]);const link=pick(["logit","probit","cloglog"]);const f="y ~ x + g"+(o.nominal?"":"")+pick([""," + w"]);const F=o.nominal?f.replace(" + g",""):f;
 const R={};for(const k in L){try{const D={...d,y:L[k].factor?d.y:d.y};const fit=L[k].clm(F,{...d,y:d.y.map(v=>"L"+v)},{...o,link});const w=[];L[k].setWarningHandler?.(q=>w.push(q.message??q));const t=performance.now();const ci=L[k].clmConfint(fit);R[k]={fit,ci,w,t:performance.now()-t}}catch(e){R[k]={err:e.message.slice(0,150)}}}
 const key=JSON.stringify(o);const C=c[key]??={n:0,err:0,errNew:0,same:0,diffOld:0,diffMid:0,maxt:0};C.n++;
 if(R.new.err){C.err++;if(!R.old.err){C.errNew++;ex.push("ERR "+key+R.new.err)}continue}C.maxt=Math.max(C.maxt,R.new.t);
 const J=q=>q.err?q.err:JSON.stringify(q.ci,(k,v)=>k==="warnings"||k==="dataUsage"?undefined:typeof v==="number"?(Number.isFinite(v)?+v.toPrecision(5):String(v)):v);
 if(J(R.new)===J(R.old))C.same++;else{C.diffOld++;if(J(R.new)!==J(R.mid))C.diffMid++;if(ex.length<9)ex.push([n,key,link,F,"\n   new "+J(R.new).slice(0,330),"\n   mid "+J(R.mid).slice(0,330),"\n   old "+J(R.old).slice(0,330),"\n  "+JSON.stringify(R.new.ci.warnings??R.new.w).slice(0,200)].join(" "))}}
console.table(c);console.log(ex.join("\n"));
