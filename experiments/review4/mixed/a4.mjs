import {N,O,T} from "./h.mjs";import {gen} from "./a2.mjs";
for(const s of [1005,1009,1013]){const d=gen(s,"big");console.log(s,d.y.length);
for(const ty of ["I","II","III"])for(const c of [0,20,100,300,2000])console.log(ty,c,...[N,O].map(L=>{const r=T(()=>{const f=L.lmer("y ~ x * f + (x | g)",{...d,x:d.x.map(v=>v+c)});const a=L.lmerAnova(f,{type:ty});return a.terms.map((t,i)=>t+" "+a.F[i].toFixed(4)+"/"+a.denDF[i].toFixed(1)).join("  ")});return (r.err??r)+" |"}))}
