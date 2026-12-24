import {load,rng,norm} from "./common.mjs";import {deltaOf} from "./dense.mjs";
for(const f of ["old","mid","new"]){const m=await load(f);const u=rng(17),z=norm(u);const c={n:0},ex=[];const t0=Date.now();for(let r=0;r<30&&Date.now()-t0<25000;r++){const s=[4,1,12][r%3],d=[0,1,2][Math.floor(u()*3)],D=s>1?Math.floor(u()*2):0,nd=d+D*s,n=nd+40,del=deltaOf(d,D,s);const w=[];let y=[];const ph=u()*.9;for(let t=0;t<n;t++){w.push((w[t-1]??0)*ph+z());let v=w[t];if(t>=nd)for(let k=0;k<nd;k++)v+=del[k]*y[t-k-1];y.push(v+(nd?0:20))}
if(r%2)for(let i=0;i<n;i++)if(u()<.08)y[i]=NaN;const x=r%5===0?[y.map((_,t)=>Math.sin(t))]:undefined;
const o={frequency:s,d,D,maxP:1,maxQ:1,...(x?{xreg:x}:{}),stepwise:false};let g;try{g=m.autoArima(y,o)}catch(e){c[e.message.slice(0,60)]=(c[e.message.slice(0,60)]??0)+1;continue}c.n++;
const drift=g.coef.length>(g.arma[0]+g.arma[1]+g.arma[2]+g.arma[3])+(x?1:0);let best=[g.aicc??Infinity];const pars=g.arma;
let bb=Infinity,bo;for(let p=0;p<3;p++)for(let q=0;q<3;q++)for(const P of s>1?[0,1]:[0])for(const Q of s>1?[0,1]:[0])for(const inc of [false,true]){if(d+D>1&&inc)continue;if(p+q+P+Q>5)continue;try{const h=m.forecastArima(y,{order:[p,d,q],seasonal:{order:[P,D,Q],period:s},...(d+D===0?{includeMean:inc}:{includeDrift:inc}),...(x?{xreg:x}:{})});const a=h.aicc;if(a<bb){bb=a;bo=[p,d,q,P,D,Q,inc,h.nobs,h.coef.map(v=>+v.toFixed(3))]}}catch{}}
if(g.aicc-bb>1){c.worse=(c.worse??0)+1;ex.push([r,s,d,D,r%2,"chosen",pars,g.nobs,g.aicc,"best",bb,...bo])}}
console.log(f,JSON.stringify(c));console.log(ex.slice(0,8).map(v=>JSON.stringify(v)).join("\n"))}
