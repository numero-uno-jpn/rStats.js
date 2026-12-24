const L={};for(const k of ["old","mid","new"]){L[k]=await import("../lib/"+k+".mjs");L[k].setWarningHandler?.(()=>{})}
const log=console.log;console.log=()=>{};console.warn=()=>{};
const a=[3,5,1,9,4.5,7],Mx=[[3,5],[7,9],[2,4]];const J=v=>{try{return JSON.stringify(v,(k,x)=>typeof x==="number"&&!Number.isFinite(x)?String(x):x)?.slice(0,4000)}catch{return String(v)}};
const inputs={vec:a,mat:Mx,num:0.7,int:4,ta:Float64Array.from(a),str:["a","b","a"],df:{g:["a","b","a"],v:[1,2,3]}};
const out={};
const T00=Date.now(),slow=[];for(const name of Object.keys(L.new)){if(Date.now()-T00>50000){log("stopped at",name);break}const t1=Date.now();if(process.stderr.write(name+"\n")&&false)continue;if(typeof L.new[name]!=="function"||typeof L.old[name]!=="function"||/^set|Seed|Warning|^RNG|cb2skip/.test(name))continue;
 for(const [k,v] of Object.entries(inputs)){const res={};for(const lk in L){const f=L[lk][name];const run=g=>{try{L[lk].setSeed(1);return J(g())}catch(e){return "ERR "+e.message.slice(0,200)}};
  const wrap=mk=>()=>{let r;mk().forEach((...z)=>{r=f(...z)});return r};
  res[lk]={plain:run(()=>f(v)),map:run(()=>[v].map(f)[0]),from:run(()=>Array.from([v],f)[0]),setFE:run(wrap(()=>new Set([v]))),mapFE:run(wrap(()=>new Map([["k",v]]))),mapIx:run(wrap(()=>new Map([[0,v]]))),undef:run(()=>f(v,undefined)),nul:run(()=>f(v,null)),empty:run(()=>f(v,{})),frozen:run(()=>f(v,Object.freeze({})))}}
  for(const fn of Object.keys(res.new)){const n=res.new[fn],m=res.mid[fn],o=res.old[fn];const E=x=>x?.startsWith("ERR");
   if(n!==m){const key=fn+" new"+(E(n)?"ERR":"val")+" mid"+(E(m)?"ERR":"val");(out[key]??=[]).push(name+"/"+k+(E(n)?" <"+n.slice(4,110)+">":""))}
   if(n!==o&&E(n)&&!E(o)&&fn!=="map"&&fn!=="from"&&fn!=="setFE"){(out["VSOLD "+fn+" newERR oldval"]??=[]).push(name+"/"+k+" <"+n.slice(4,90)+">")}
  }}}
for(const k in out)log(k,out[k].length,"\n   ",out[k].slice(0,+process.argv[2]||14).join("\n    "));
