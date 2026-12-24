import {M,rng,st} from "./h.mjs";
// interpolate: cluster then gap: within-cluster fits
for(const gap of [20,40,44,45,46,50,100,190,200,210,400,1000])for(const degree of [1,2]){const r=rng(3);const x=[],y=[];const f=v=>v<5?20+30*v+40*v*v:60;for(let i=0;i<30;i++){x.push(i/29);y.push(f(i/29)+.5*r.z())}for(let i=0;i<30;i++){x.push(1+gap+i/29);y.push(60+.5*r.z())}
 const o={span:.3,degree};const E=Object.entries(M).map(([k,m])=>{const q=m.loess(x,y,o);return [k,Math.max(...q.fitted.slice(0,30).map((v,i)=>Math.abs(v-f(x[i])))),q.fitted[29],q.s,q.enp]});console.log(gap,degree,st(E))}
