import {N,O,T} from "./h.mjs";import {gen} from "./a2.mjs";
const t0=Date.now();const big=process.argv[2]==='big';const bad={};let n=0;
for(let s=1000;Date.now()-t0<50000;s++){const d=gen(s,big);const form=["y ~ x + (x | g)","y ~ x * f + (x | g)","y ~ x + z + (x | g)","y ~ f + z + x + (x | g)"][s%4];n++;
 for(const [nm,L] of [["new",N],["old",O]]){const cs=[0,20,100,400,900,3000];const v=cs.map(c=>{const r=T(()=>L.lmer(form,{...d,x:d.x.map(v=>v+c)},{REML:s%2===0}));return r.err?NaN:s%2?r.deviance:r.REMLcrit});
 const m=Math.min(...v.filter(isFinite));v.forEach((q,i)=>{const k=nm+" c"+cs[i];bad[k]??={err:0,above:0,ex:[]};if(Number.isNaN(q)&&isFinite(m))bad[k].err++;else if(q>m+1e-3){bad[k].above++;bad[k].ex.push([s,+(q-m).toFixed(3)])}})}}
console.log(n);for(const k in bad)console.log(k,bad[k].err,bad[k].above,JSON.stringify(bad[k].ex.slice(0,6)));
