import {readFileSync} from "node:fs";
const e=JSON.parse(readFileSync("lo.json")).find(e=>e.c.id==="loess#3149").c.frames.d,rb=JSON.parse(readFileSync("rb.json"));
for(const v of["now","released"]){const L=await import("/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/lib/"+v+".mjs");
for(const surface of["direct"])for(const o of[0,100000]){const x=e.x.map(u=>u-o);
 for(const iterations of[1,2,3,4])console.log(v,o,"iter",iterations,L.loess(x,e.y,{family:"symmetric",surface,iterations}).fitted.map(u=>+u.toFixed(3)).join(" "));
 const f=L.loess(x,e.y,{surface,weights:rb});console.log(v,o,"gaussian with these weights",f.fitted.map(u=>+u.toFixed(3)).join(" "),f.warnings)}}
