import {readFileSync} from "node:fs";
const L=await import("/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/lib/"+process.argv[2]+".mjs");
for(const e of JSON.parse(readFileSync("lo.json"))){const c=e.c,i=c.id.split('#')[1],a=c.args;if(!['663','1328','1379','2121','2768','3805','3149','821','1735'].includes(i))continue;
 const k=c.frames.d.x.map((v,j)=>v!==null&&c.frames.d.y[j]!==null),x=c.frames.d.x.filter((_,j)=>k[j]),y=c.frames.d.y.filter((_,j)=>k[j]);
 const lo=Math.min(...x),hi=Math.max(...x),g=['3149','1735'].includes(i)?[...x].sort((p,q)=>p-q):Array.from({length:17},(_,j)=>lo+(hi-lo)*j/16);
 for(const surface of['interpolate','direct']){const f=L.loess(x,y,{span:a.span??.75,degree:a.degree??2,family:a.family??'gaussian',surface});const p=L.predictLoess(f,g);console.log(i,surface,(p.fit??p).map(v=>+v.toPrecision(7)).join(' '),(f.warnings??[]).map(w=>w.slice(0,60)))}}
