import {load,rng,norm} from "./common.mjs";import {setup,deltaOf} from "./dense.mjs";
const M={};for(const f of ["old","new"])M[f]=await load(f);
// compare ML with CSS-ML and with ML started from init, realistic n
for(const n0 of [30,60,120])for(const [p,d,q] of [[1,0,0],[1,1,0],[1,2,0],[1,1,1],[2,1,0]])for(const ph of [.7,.9,.97]){const u=rng(7),z=norm(u);const c={},ex={};
for(let r=0;r<40;r++){const nd=d,n=n0,del=deltaOf(d,0,1);const w=[];let y=[];for(let t=0;t<n;t++){w.push((w[t-1]??0)*ph+z());let v=w[t];if(t>=nd)for(let k=0;k<nd;k++)v+=del[k]*y[t-k-1];y.push(+(v+(t?0:50)).toFixed(3))}
for(const f in M){const fits={};for(const k of ["ML","CSS-ML"])try{fits[k]=M[f].arima(y,{order:[p,d,q],method:k})}catch(e){}
const init=[.8,...Array(p+q-1).fill(0),...(d?[]:[50])];try{fits.init=M[f].arima(y,{order:[p,d,q],method:"ML",init})}catch{}
const b=Math.max(...Object.values(fits).map(g=>g.coef.slice(0,p).reduce((a,b)=>a+b,0)>.9999?-Infinity:g.loglik));for(const k in fits)if(b-fits[k].loglik>.05){c[f+k]=(c[f+k]??0)+1;if(f==="new")ex[k]??=[r,fits[k].coef.map(v=>+v.toFixed(5)),+fits[k].loglik.toFixed(3),b]}}}
if(Object.keys(c).length)console.log(n0,p,d,q,ph,JSON.stringify(c),JSON.stringify(ex))}
