import {load,rng,norm,refLoess} from "./common.mjs";
const M={};for(const f of ["old","mid","new"])M[f]=await load(f);
// three doses x 8, second predictor continuous; prediction between doses
const out={};
for(const jit of [0,1e-9,1e-8,1e-7,1e-6,1e-5,1e-4,1e-3])for(const x0d of [1.02,1.1,1.3])for(const degree of [1,2]){const row={};let refmax=0;
for(const f in M){const u=rng(5),z=norm(u);let mx=0;for(let r=0;r<60;r++){const X=[],y=[];for(const d of [1,2,3])for(let i=0;i<12;i++){const a=u()*10,b=d+jit*(u()-.5)*2;X.push([a,b]);y.push(20+a+3*d+z()*.4)}
const o={span:.25,degree};const g=[[2,x0d],[5,x0d],[8,x0d]];const p=M[f].predictLoess(M[f].loess(X,y,o),g).fit;p.forEach((v,i)=>{mx=Math.max(mx,Math.abs(v-(20+g[i][0]+3*x0d)));if(f==="new"){const q=refLoess(X,X.map(()=>1),g[i],o);refmax=Math.max(refmax,Math.abs(q.row.reduce((a,l,k)=>a+l*y[k],0)-(20+g[i][0]+3*x0d)))}})}row[f]=mx}
console.log(jit,x0d,degree,Object.values(row).map(v=>v.toPrecision(3)).join(" "),"exact WLS",refmax.toPrecision(3))}
