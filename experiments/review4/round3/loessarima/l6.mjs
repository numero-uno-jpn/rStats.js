import {load,rng,norm} from "./common.mjs";
const M={};for(const f of ["old","mid","new"])M[f]=await load(f);
for(const p of [1,2])for(const span of [.4,.75])for(const nd of [2,3])for(const jit of [0,1e-9,1e-7,1e-6,1e-5,1e-4,1e-3,1e-2]){const c={},mx={};let tot=0;
for(const f in M){c[f]=0;mx[f]=0;tot=0;const u=rng(5),z=norm(u);for(let r=0;r<20;r++){const X=[],y=[];for(let d=1;d<=nd;d++)for(let i=0;i<12;i++){const a=u()*10,b=d+jit*(u()-.5)*2;X.push(p===1?[b]:[a,b]);y.push(20+(p>1?a:0)+3*d+z()*.4)}
const g=[];for(let b=1.05;b<nd;b+=.2)for(const a of p===1?[5]:[2,5,8])g.push(p===1?[b]:[a,b]);
const v=M[f].predictLoess(M[f].loess(X,y,{span,surface:"direct"}),g).fit;v.forEach((q,i)=>{tot++;const e=Math.abs(q-(20+(p>1?g[i][0]:0)+3*g[i].at(-1)));if(!(e<10))c[f]++;mx[f]=Math.max(mx[f],e)})}}
console.log(`p=${p} span=${span} doses=${nd} jit=${jit}`,"off>10 of",tot,Object.keys(M).map(f=>f+":"+c[f]+" max "+mx[f].toPrecision(3)).join("  "))}
