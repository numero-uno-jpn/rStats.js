import {N,M,O,rng,q} from "./h.mjs";
const u=rng(8),P=[[0,1],[1,2],[2,3],[0,3]],y=[],V=[],lv=[],st=[];for(let i=0;i<16;i++){const b=u.n()*.5;for(const l of P[i%4]){lv.push("L"+l);st.push("s"+i);y.push(+(b+.3*u.n()+.2*l).toFixed(3));V.push(.05);}}
const o={random:"~ lv | st",struct:"UN",mods:"~ lv",data:{lv,st}};const f=N.rmaMv(y,V,o);
// robust CR1 by hand from the sandwich with the marginal covariance built from the estimates
const J=4,idx=(i,j)=>{const a=Math.min(i,j),b=Math.max(i,j);let c=0;for(let p=0;p<a;p++)c+=J-1-p;return c+b-a-1;};const L=lv.map(l=>+l[1]);const k=y.length;
const S=y.map((_,a)=>y.map((_,b)=>(a===b?V[a]:0)+(st[a]===st[b]?(L[a]===L[b]?f.tau2[L[a]]:Math.sqrt(f.tau2[L[a]]*f.tau2[L[b]])*f.rho[idx(L[a],L[b])]):0)));
const X=L.map(l=>[1,+(l===1),+(l===2),+(l===3)]);const inv=A=>{const n=A.length,B=A.map((r,i)=>[...r,...r.map((_,j)=>+(i===j))]);for(let i=0;i<n;i++){let p=i;for(let r=i;r<n;r++)if(Math.abs(B[r][i])>Math.abs(B[p][i]))p=r;[B[i],B[p]]=[B[p],B[i]];const d=B[i][i];B[i]=B[i].map(v=>v/d);for(let r=0;r<n;r++)if(r!==i){const t=B[r][i];B[r]=B[r].map((v,j)=>v-t*B[i][j]);}}return B.map(r=>r.slice(n));};
const mul=(A,B)=>A.map(r=>B[0].map((_,j)=>r.reduce((s,v,i)=>s+v*B[i][j],0))),T=A=>A[0].map((_,j)=>A.map(r=>r[j]));const W=inv(S),C=inv(mul(T(X),mul(W,X))),bt=mul(C,mul(T(X),mul(W,y.map(v=>[v]))));const e=y.map((v,i)=>v-X[i].reduce((s,x,j)=>s+x*bt[j][0],0));const XW=mul(T(X),W);let Me=C.map(r=>r.map(()=>0));for(const c of new Set(st)){const g=XW.map(r=>r.reduce((s,v,i)=>s+(st[i]===c?v*e[i]:0),0));Me=Me.map((r,i)=>r.map((v,j)=>v+g[i]*g[j]));}const R=mul(C,mul(Me,C)),n=16;
console.log("beta",f.beta,bt.flat(),"se",f.se,C.map((r,i)=>Math.sqrt(r[i])),"QM",f.QM);const ro=N.robustRma(f,st);console.log("robust",ro.se,R.map((r,i)=>Math.sqrt(r[i]*n/(n-4))));console.log(N.predictRmaMv(f,{newmods:[[1,0,0]],tau2Levels:[2]}),f.rho,f.fixed.rho,f.warnings);
const c=N.rmaMv(y,V,{...o,cvvc:true});console.log(c.vvcNames,c.warnings.length);
