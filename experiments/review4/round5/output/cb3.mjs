const L={};for(const k of ["mid","new"]){L[k]=await import("../lib/"+k+".mjs");L[k].setWarningHandler?.(()=>{})}
const log=console.log;console.log=()=>{};console.warn=()=>{};
const a=[3,5,1,9,4.5,7],Mx=[[3,5],[7,9],[2,4]];const J=v=>{try{return JSON.stringify(v,(k,x)=>typeof x==="number"&&!Number.isFinite(x)?String(x):x)?.slice(0,4000)}catch{return String(v)}};
const inputs={vec:a,mat:Mx,num:0.7,int:4,ta:Float64Array.from(a),str:["a","b","a"],df:{g:["a","b","a"],v:[1,2,3]}};
const from=process.argv[2]||"";const names=Object.keys(L.new).sort();const T=Date.now(),out={};
for(const name of names){if(name<from)continue;if(typeof L.new[name]!=="function"||typeof L.mid[name]!=="function"||/^set|Seed|Warning|^RNG/.test(name))continue;if(Date.now()-T>45000){log("stopped",name);break}
 for(const [k,v] of Object.entries(inputs)){const R={};for(const lk in L){const f=L[lk][name];const run=g=>{try{L[lk].setSeed(1);return J(g())}catch(e){return "ERR "+e.message.slice(0,200)}};
 const each=c=>()=>{let r;c.forEach((...z)=>{r=f(...z)});return r};R[lk]={plain:run(()=>f(v)),set:run(each(new Set([v]))),two:run(()=>f(v,v))}}
 const E=x=>x?.startsWith("ERR"),n=R.new,m=R.mid;
 if(!E(n.plain)&&E(n.set)&&m.set===m.plain)(out["new refuses, mid right"]??=[]).push(name+"/"+k+" "+n.set.slice(0,90));
 if(!E(n.set)&&n.set!==n.plain)(out["value but not f(x)"+(E(n.plain)?" (f(x) errs)":"")]??=[]).push(name+"/"+k);
 }}
for(const k in out)log(k,out[k].length,"\n  "+out[k].slice(0,60).join("\n  "));
