import {M,rng,st} from "./h.mjs";
// A: predict at own (rounded) data points equals fitted?
{const base=[.1,.2,.3,.4,.5,.6,.7,.8];const x=[],y=[];let k=0;for(const v of base)for(let j=0;j<5;j++){x.push(v===.3&&j%2?.1+.2:v);y.push(25+10*v+((k++*7)%5-2)/5)}
for(const surface of ["direct","interpolate"])for(const span of [.1,.125,.15,.3])for(const degree of [0,1,2]){const L=[];for(const f in M){const q=M[f].loess(x,y,{span,degree,surface});const p=M[f].predictLoess(q,x).fit;const j=x.findIndex(v=>v===.1+.2);const i=x.indexOf(.3);L.push([f,"fit .3",q.fitted[i],q.fitted[j],"pred .3",p[i],p[j]])}console.log(surface,span,degree,st(L))}}
// two predictors
{const x=[],y=[];let k=0;for(const a of [.1,.2,.3,.4,.5])for(const b of [1,2,3])for(let j=0;j<4;j++){x.push([a===.3&&j%2?.1+.2:a,b]);y.push(25+10*a+b+((k++*7)%5-2)/5)}
for(const span of [.05,.0667,.1,.3]){const L=[];for(const f in M){const q=M[f].loess(x,y,{span,degree:1});const p=M[f].predictLoess(q,x).fit;const d=p.map((v,i)=>Math.abs(v-q.fitted[i]));L.push([f,"nan",p.filter(Number.isNaN).length,"fittednan",q.fitted.filter(Number.isNaN).length,"max",Math.max(...d.filter(v=>!isNaN(v)))])}console.log("2p",span,st(L))}}
