const L={};for(const k of ["old","new"]){L[k]=await import("../lib/"+k+".mjs");L[k].setWarningHandler?.(()=>{})}
const log=console.log;console.log=()=>{};const N=L.new,O=L.old;
const x=[1.2,-.3,.4,.9,-1.1,.2,.8],y=[2,1.5,.2,3,1.1,.7,2.2],d={y,x,g:["a","b","a","b","a","b","a"]};
const raw=[],vals=[];
for(const n of Object.keys(N)){if(typeof N[n]!=="function"||typeof O[n]!=="function"||/^set|Seed|Warning|^RNG|^p?p?r$|ppr|loess/.test(n))continue;
 for(const [l,args] of Object.entries({one:[x],two:[x,y],form:["y ~ x",d],grp:[x,d.g]})){const g=(M,a)=>{try{M.setSeed(1);return JSON.stringify(M[n](...a))}catch(e){return "ERR "+e.constructor.name+" "+e.message.slice(0,120)}};
  const p=g(N,args);if(p?.startsWith("ERR"))continue;const q=g(N,[...args,null]),u=g(N,[...args,undefined]),f=g(N,[...args,{}]);const s=g(N,[...args,Object.freeze(Object.create(null))]);
  if(q?.startsWith("ERR")&&/Cannot read|not iterable|undefined|null \(/.test(q))raw.push(n+"/"+l+(g(O,[...args,null]).startsWith("ERR")?"":" OLDOK "));
  if(u!==p)vals.push("undef "+n+"/"+l+" "+u?.slice(0,100));if(f!==p)vals.push("{} "+n+"/"+l+" "+f?.slice(0,100));if(s!==f)vals.push("nullproto "+n+"/"+l+" "+s?.slice(0,100));}}
log("raw TypeError for null options",raw.length,raw.filter(v=>/OLDOK/.test(v)).length,raw.filter(v=>/OLDOK/.test(v)).join(" "));log(vals.length,[].join("\n"));
