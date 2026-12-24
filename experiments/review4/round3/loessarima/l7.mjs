import {load,rng,norm} from "./common.mjs";
const M={};for(const f of ["old","mid","new"])M[f]=await load(f);
for(const surface of ["interpolate","direct"])for(const span of [.3,.4,.5,.75])for(const degree of [1,2])for(const alt of [false,true]){const c={},mx={},fmx={},ex={};
for(const f in M){c[f]=0;mx[f]=fmx[f]=0;const u=rng(5),z=norm(u);for(let r=0;r<20;r++){const X=[],y=[];
const D=[[.1,.1],[.2,.2],[.3,.1+.2],[.4,.4],[.5,.5],[.6,.2*3],[.7,.1*7]];for(const [a,b] of D)for(let i=0;i<8;i++){X.push(alt&&i%2?b:a);y.push(20+30*a+z()*.4)}
const g=[.12,.15,.22,.25,.29,.32,.35,.45,.55,.58,.65,.68];
const fit=M[f].loess(X,y,{span,degree,surface});fit.fitted.forEach((q,i)=>{fmx[f]=Math.max(fmx[f],Math.abs(q-20-30*X[i]))});
M[f].predictLoess(fit,g).fit.forEach((q,i)=>{const e=Math.abs(q-20-30*g[i]);if(!(e<5))c[f]++;if(!(e<=mx[f])){mx[f]=e;ex[f]=[r,g[i],q]}})}}
console.log(surface,span,degree,alt?"0.3 & 0.1+0.2":"exact",Object.keys(M).map(f=>`${f}: off ${c[f]}/240 max ${mx[f].toPrecision(3)} fitted ${fmx[f].toPrecision(3)}`).join(" | "),JSON.stringify(ex.new))}
