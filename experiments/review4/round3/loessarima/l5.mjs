import {load,rng,norm,refLoess} from "./common.mjs";
const M={};for(const f of ["old","mid","new"])M[f]=await load(f);
for(const jit of [0,1e-9,1e-7])for(const x0d of [1.3])for(const degree of [1,2]){const u=rng(5),z=norm(u);const hit=[];for(let r=0;r<60;r++){const X=[],y=[];for(const d of [1,2,3])for(let i=0;i<12;i++){const a=u()*10,b=d+jit*(u()-.5)*2;X.push([a,b]);y.push(20+a+3*d+z()*.4)}
const o={span:.25,degree};const g=[[2,x0d],[5,x0d],[8,x0d]];const p={};for(const f in M)p[f]=M[f].predictLoess(M[f].loess(X,y,o),g).fit;
g.forEach((q,i)=>{const t=20+q[0]+3*x0d;if(Math.abs(p.new[i]-t)>100){const R=refLoess(X,X.map(()=>1),q,o);hit.push({r,i,v:[p.old[i],p.mid[i],p.new[i]],nb:R.idx.map((k)=>[+X[k][0].toFixed(3),X[k][1]-1,+R.w[k].toExponential(2)])})}})}
console.log(jit,degree,hit.length,JSON.stringify(hit.slice(0,3)))}
