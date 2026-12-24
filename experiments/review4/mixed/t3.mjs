import {N,O,rng,T} from "./h.mjs";
const t00=Date.now();let cnt=0;const bad={};
for(let s=+(process.argv[2]??1);Date.now()-t00<52000;s++){const R=rng(s*131);const fam=["binomial","poisson","Gamma","gaussian"][s%4];const d={y:[],x:[],g:[],h:[],z:[],w:[]};const G=4+R.i(7),ss=R.u()*2;const sl=R.u()*1.2;
 for(let k=0;k<G;k++){const a=R.n()*ss,b=R.n()*sl;for(let j=0;j<4+R.i(4);j++){const x=Math.round(R.n()*32)/32;const h=R.i(4);const e=a+.4*x+b*x;d.x.push(x);d.z.push(R.n());d.g.push("g"+k);d.h.push("h"+h);d.w.push([.5,1,2,3][R.i(4)]);
 d.y.push(fam==='binomial'?+(R.u()<1/(1+Math.exp(-e))):fam==='poisson'?(()=>{let l=Math.exp(-Math.exp(Math.min(e,3))),q=1,c=-1;do{q*=R.u();c++}while(q>l);return c})():Math.exp(e*.5)*(.2+R.u()))}}
 const f=["y ~ x + (x | g)","y ~ x + z + (x | g) + (1 | h)"][R.i(3)?0:1];const o={family:fam};if(fam==='Gamma'||fam==='gaussian')o.link="log";if(R.u()<.2)o.nAGQ=0;
 const cs=[[0,1],[100,1],[3000,1],[1e5,1],[0,1000],[0,.001]];const r=cs.map(([c,u])=>T(()=>N.glmer(f,{...d,x:d.x.map(v=>(v+c)*u)},o)));cnt++;
 const m=Math.max(...r.map(v=>v.err?-Infinity:v.logLik));r.forEach((v,i)=>{const k=cs[i].join("/");bad[k]??={err:[],low:[],se:[]};if(v.err){if(isFinite(m))bad[k].err.push([s,fam,f,JSON.stringify(o),v.err,m])}else if(v.logLik<m-1e-4)bad[k].low.push([s,fam,f,o.nAGQ,v.logLik,m,v.singular]);else{const se=v.coefTable.stdError[1]*cs[i][1],s0=r[0].err||r[0].logLik<m-1e-4?se:r[0].coefTable.stdError[1];if(Math.abs(se/s0-1)>1e-3)bad[k].se.push([s,fam,f,o.nAGQ,se,s0,v.vcovFrom,r[0].vcovFrom])}})}
console.log(cnt);for(const k in bad){console.log(k,"err",bad[k].err.length,"low",bad[k].low.length,"se",bad[k].se.length);for(const q of ["err","low","se"])bad[k][q].slice(0,4).forEach(v=>console.log("   ",q,JSON.stringify(v)))}
