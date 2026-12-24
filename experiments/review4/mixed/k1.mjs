import {N,O,T} from "./h.mjs";import {gen} from "./a2.mjs";
const rk=(M)=>{M=M.map(r=>r.slice());let r=0;for(let c=0;c<M[0].length;c++){let p=-1,b=1e-9;for(let i=r;i<M.length;i++)if(Math.abs(M[i][c])>b){b=Math.abs(M[i][c]);p=i}if(p<0)continue;[M[r],M[p]]=[M[p],M[r]];for(let i=r+1;i<M.length;i++){const f=M[i][c]/M[r][c];for(let j=c;j<M[0].length;j++)M[i][j]-=f*M[r][j]}r++}return r};
for(let s=1000;s<1182;s++){const d=gen(s);const i=s%4;const form=["y ~ x + (x | g)","y ~ x * f + (x | g)","y ~ x + z + (x | g)","y ~ f + z + x + (x | g)"][i];
 const r=[0,20,400,3000].map(c=>T(()=>N.lmer(form,{...d,x:d.x.map(v=>v+c)},{REML:s%2===0})));if(!r.some(v=>v.err))continue;
 const gs=[...new Set(d.g)];const X=d.x.map((x,q)=>{const f=[d.f[q]==="b"?1:0,d.f[q]==="c"?1:0];return [...[[],[...f,x*f[0],x*f[1]],[d.z[q]],[...f,d.z[q]]][i],...gs.flatMap(g=>d.g[q]===g?[1,x]:[0,0])]});
 console.log(s,"n",d.y.length,"rank[X Z]",rk(X),"of",X[0].length,r.map(v=>v.err?"ERR "+v.err.slice(6,40):(s%2?v.deviance:v.REMLcrit).toFixed(3)+" s="+v.sigma.toFixed(3)).join(" | "))}
