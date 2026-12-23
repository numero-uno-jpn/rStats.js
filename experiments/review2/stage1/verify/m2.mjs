import * as m from "../lib/rstats.mjs";
const s=["axu","axv","byu","byv","cxw","cyw","ayu","bxw","axu"],F=(k)=>{const v=s.map(t=>t[k]),lv=[...new Set(v)].sort();return {levels:lv,codes:v.map(x=>lv.indexOf(x)+1)}};
for(const d of [{A:s.map(v=>v[0]),B:s.map(v=>v[1]),C:s.map(v=>v[2])},{A:F(0),B:F(1),C:F(2)},s.map(v=>[...v])])try{const r=m.mjca(d,{lambda:"indicator"});console.log({rowdist0:r.rowdist[0],norm:Math.hypot(...r.rowpcoord[0]),sum:r.rowinertia.reduce((a,b)=>a+b,0),T:r.inertiaT});break}catch(e){console.log(e.message)}
