import {L,js,t} from "./common.mjs";
const x=[0.4,0.4,0.30000000000000004,0.2,0,0.1,0,0],w=[1,0,1,1,1,1,1,1];
for(const [k,m] of Object.entries(L)){for(const [a,b] of [[x,w],[x.map(v=>Math.round(v*10)),w],[x.filter((_,i)=>w[i]),w.filter(v=>v)],[x.filter((_,i)=>w[i]).map(v=>Math.round(v*10)),w.filter(v=>v)]]){const r=m.ckmeans(a,[1,5],{y:b});console.log(k,js(a),"clusters",r.centers.length,Object.entries(r).filter(([n])=>!["dataUsage","cluster","centers","warnings"].includes(n)).map(([n,v])=>n+" "+js(v)).join(" ").slice(0,420))}}
