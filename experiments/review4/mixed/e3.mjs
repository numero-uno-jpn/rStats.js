import {N,O,rng,T} from "./h.mjs";
const t0=Date.now();
for(let s=+process.argv[2];Date.now()-t0<45000;s++){const R=rng(s*13);const d={y:[],x:[],g:[]};const G=6+R.i(4);for(let k=0;k<G;k++){const a=R.n(),b=a*.4+R.n()*.05;for(let j=0;j<6;j++){const x=R.i(5);d.x.push(x);d.g.push("g"+k);d.y.push(a+.5*x+b*x+R.n()*1.2)}}
 const f=N.lmer("y~x+(x|g)",d,{REML:s%2===0});const c=f.varCorr[0].corr[0][1];if(!(Math.abs(c)>.999999))continue;
 const out=[];for(const [n,L,sh,u] of [["N",N,0,1],["N+300",N,300,1],["N+2000",N,2000,1],["Nx1000",N,0,1000],["O",O,0,1]]){const t=performance.now();const r=T(()=>L.confintLmer(L.lmer("y~x+(x|g)",{...d,x:d.x.map(v=>(v+sh)*u)},{REML:s%2===0}),{oldNames:undefined}));if(r.err&&/oldNames/.test(r.err)){}
 const q=T(()=>L.confintLmer(L.lmer("y~x+(x|g)",{...d,x:d.x.map(v=>(v+sh)*u)},{REML:s%2===0})));out.push([n,q.err??q.names?.map((m,i)=>m+"["+(q.lower[i]*(i===q.names.length-1||i===2?u:1)).toPrecision(5)+","+(q.upper[i]*(i===q.names.length-1||i===2?u:1)).toPrecision(5)+"]").join(" ")??JSON.stringify(q),q.warnings?.join("|").slice(0,150),(performance.now()-t).toFixed(0)].join(" "))}
 console.log(s,c,"\n "+out.join("\n "));}
