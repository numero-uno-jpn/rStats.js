// profile confintLmer: one data set at several origins; old and new. args: seed, shifts...
import {N,O,rng,T} from "./h.mjs";
const [,,s,...shs]=process.argv;
const gen=s=>{const R=rng(s*13);const d={y:[],x:[],g:[]};const G=8+R.i(4);for(let k=0;k<G;k++){const a=R.n(),b=R.n()*.5;for(let j=0;j<5;j++){const x=R.i(5);d.x.push(x);d.g.push("g"+k);d.y.push(a+.5*x+b*x+R.n()*.6)}}return d};
const d=gen(+s);
for(const q of shs){const [L,sh]=[q[0],+q.slice(1)];const t=performance.now();const r=T(()=>({N,O})[L].confintLmer(({N,O})[L].lmer("y~x+(x|g)",{...d,x:d.x.map(v=>v+sh)})));
console.log(s,L,sh,r.err??JSON.stringify([r.lower.map(v=>+v.toPrecision(8)),r.upper.map(v=>+v.toPrecision(8)),r.warnings]),(performance.now()-t).toFixed(0)+"ms")}
