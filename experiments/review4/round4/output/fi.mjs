import {N,O,rng,T} from './c.mjs';
const r=rng(1);const L={N,O}[process.argv[2]];const kind=process.argv[3];
const mk={bin:()=>Array.from({length:12},(_, i)=>i%2),mat:()=>Array.from({length:8},()=>Array.from({length:4},()=>5+Math.floor(r()*3))),tab:()=>Array.from({length:3},()=>Array.from({length:3},()=>1+Math.floor(r()*9))),matdec:()=>Array.from({length:8},()=>Array.from({length:4},()=>5+r()))}[kind];
const x=mk();const t=Date.now();const a=T(()=>L.fisherTest(x));console.log(kind,process.argv[2],Date.now()-t,"ms",a.err??a.pValue);
