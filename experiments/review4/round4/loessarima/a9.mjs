import {M,rng,st} from "./h.mjs";import * as A from "./a.mjs";
// residuals of ML fits = dense standardised innovations (complete data)
let mx=0,b=[];for(let s=1;s<=60;s++){const r=rng(s*3);const S=[1,4,7][s%3],d=s%2+1,D=S>1?s%3==1?1:2:0;const a=A.dpoly(d,D,S);const n=a.length+40;const w=[];for(let t=0;t<n+100;t++)w.push(r.z()+(t?.6*w[t-1]:0));const y=[];for(let t=0;t<n;t++)y.push(t<a.length-1?r.z()*3:w[t+100]-a.slice(1).reduce((z,q,k)=>z+q*y[t-k-1],0));const L=[0,100,45000][s%4%3];const x=y.map(v=>v+L);
 const f=M.new.arima(x,{order:[1,d,0],seasonal:{order:[0,D,0],period:S},method:s%2?"ML":"CSS-ML"});const W=A.diff(x,a),g=A.acov([f.coef[0]],[],W.length);const Lc=A.chol(W.map((_,i)=>Array.from({length:i+1},(_,j)=>g[i-j])));const e=A.fsub(Lc,W);const nd=a.length-1;let q=0;e.forEach((v,i)=>q=Math.max(q,Math.abs(v-f.residuals[i+nd])));const lead=Math.max(...f.residuals.slice(0,nd).map(Math.abs));if(q>.01||lead>3)b.push([s,S,d,D,L,q,"lead",lead,f.coef,f.sigma2])}
console.log(b.length);b.slice(0,12).forEach(v=>console.log(st(v)));
// finding details 1: sessions
const {u,z}=rng(8);const x=[],y=[];for(let i=0;i<20;i++){x.push(i*.15);y.push(20+4*i*.15+0)}for(let i=0;i<20;i++){x.push(720+i*.15);y.push(40)}
for(const k of ["old","mid","new"])for(const degree of [1,2]){const q=M[k].loess(x,y,{span:.3,degree});console.log(k,degree,st(q.fitted.slice(14,20)),q.s,q.warnings)}
console.log("true",st(y.slice(14,20)));
for(const G of [100,150,170,200,300,720]){const X=x.map(v=>v>=720?v-720+3+G:v);console.log(G,st(["old","new"].map(k=>M[k].loess(X,y,{span:.3}).fitted[19])))}
const cx=[...x],cy=[...y];console.log("loessSmooth",st(["old","new"].map(k=>M[k].loessSmooth(x,y,{span:.3,evaluation:3}))));
