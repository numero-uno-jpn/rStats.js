import {load,rng,norm} from "./common.mjs";import {setup,deltaOf} from "./dense.mjs";
// likelihood at fixed parameters: library vs dense differences
const mods={};for(const f of ["old","mid","new"])mods[f]=await load(f);const u=rng(5),z=norm(u);const R={};
for(const [d,D,s] of [[0,0,1],[1,0,1],[2,0,1],[0,1,4],[1,1,4],[1,1,12],[2,1,4],[2,1,12],[0,2,4],[1,2,4],[1,2,12],[2,2,2],[2,2,4],[2,2,12]])for(const ph of [0,.7,.95,.99,.999]){const nd=d+D*s,n=nd+40,del=deltaOf(d,D,s);let mx={old:0,mid:0,new:0},nob={};
for(let r=0;r<4;r++){const w=[],y=[];for(let t=0;t<n;t++){w.push((w[t-1]??0)*ph+z());let v=w[t];if(t>=nd)for(let k=0;k<nd;k++)v+=del[k]*y[t-k-1];else v=z()*3;y.push(v)}
const S=setup(y,{p:1,d,q:0,D,s,X:d+D?[]:[y.map(()=>1)]});const e=S.eval([ph],[],[],[],d+D?[]:[0]);
for(const f in mods){let g;try{g=mods[f].arima(y,{order:[1,d,0],seasonal:{order:[0,D,0],period:s},fixed:d+D?[ph]:[ph,0],transformPars:false,method:"ML"})}catch(err){nob[f]=err.message;continue}mx[f]=Math.max(mx[f],Math.abs(g.loglik-e.ll));nob[f]=g.nobs-S.nobs}}
console.log(`d=${d} D=${D} s=${s} ar=${ph}`,Object.entries(mx).map(([f,v])=>f+" "+v.toPrecision(3)+" dn "+nob[f]).join("  "))}
