import * as N from '../lib/new.mjs';import * as O from '../lib/old.mjs';import{rng,norm}from'./lib.mjs';
const c={};let eg;const add=k=>c[k]=(c[k]??0)+1;
for(let s=1;s<=600;s++){const r=rng(s*999983);const n=8+Math.floor(r()*40);const x=Array.from({length:n},()=>norm(r)),z=x.map(()=>+(r()<.5)),y=x.map((a,i)=>a+z[i]+norm(r)),yb=y.map(v=>+(v>.5)),yp=y.map(v=>Math.max(0,Math.round(v+1)));const w=x.map(()=>.3+2*r());
const X=x.map((a,i)=>[a,z[i],1-z[i]]);if(new Set(z).size<2)continue;
for(const[l,L]of[['new',N],['old',O]]){for(const ww of[undefined,w]){const o=ww?{weights:ww}:{};const t=ww?' w':'';
 add(l+' lm'+t+' na='+L.lm(X,y,o).coefficients.filter(Number.isNaN).length);
 for(const[f,yy]of[['gaussian',y],['binomial',yb],['poisson',yp]]){let k;try{const g=L.glm(X,yy,{family:f,...o});k=g.coefficients.filter(Number.isNaN).length}catch(e){k=e.message.slice(0,30)}add(l+' glm '+f+t+' na='+k);}}
 let k;try{const g=L.svyglm(X,y,{weights:w});k='na='+g.coefficients.filter(Number.isNaN).length;if(l==='new'&&k==='na=0'&&(!eg||n<eg.n))eg={n,X,y,w,co:g.coefficients,se:g.se,p:g.pValue,df:g.dfResidual,warn:g.warnings}}catch(e){k=e.message.slice(0,40)}add(l+' svyglm gaussian '+k)}}
for(const k of Object.keys(c).sort())console.log(k,c[k]);console.log(JSON.stringify(eg));
