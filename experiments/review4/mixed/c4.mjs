import {N,O,rng,T} from "./h.mjs";
const t0=Date.now();const w=[];const cs=[0,50,100,200,300,400,480,600];const agg={};let cnt=0;
for(let s=1;Date.now()-t0<55000;s++){const R=rng(s*53);const fam=["binomial","poisson","binomial"][s%3];const d={y:[],x:[],g:[]};const G=8+R.i(8);const sl=.3+R.u()*.8;for(let k=0;k<G;k++){const a=R.n(),b=R.n()*sl;for(let j=0;j<8;j++){const x=Math.round(R.n()*64)/64;d.x.push(x);d.g.push("g"+k);const e=a+.4*x+b*x;d.y.push(fam==='binomial'?+(R.u()<1/(1+Math.exp(-e))):(()=>{let l=Math.exp(-Math.exp(Math.min(e,3))),q=1,c=-1;do{q*=R.u();c++}while(q>l);return c})())}}
 const r=cs.map(c=>T(()=>{const f=N.glmer("y ~ x + (x | g)",{...d,x:d.x.map(v=>v+c)},{family:fam});return [f.coefTable.stdError[1],f.logLik,f.vcovFrom,f.singular]}));cnt++;if(r[0].err)continue;
 r.forEach((v,i)=>{const e=v.err?1:Math.abs(v[0]/r[0][0]-1);(agg[cs[i]]??=[]).push(e)});const m=Math.max(...r.map(v=>v.err?1:Math.abs(v[0]/r[0][0]-1)));w.push([m,s,fam,r.map(v=>v.err??[v[0].toFixed(5),v[1].toFixed(6),v[2][0],v[3]].join()).join(" ")])}
for(const c of cs){const a=agg[c].sort((p,q)=>q-p);console.log(c,a.length,">1e-3:",a.filter(v=>v>1e-3).length,">1e-2:",a.filter(v=>v>1e-2).length,"max",a.slice(0,3))}
w.sort((a,b)=>b[0]-a[0]).slice(0,5).forEach(v=>console.log(v.join(" ")));
