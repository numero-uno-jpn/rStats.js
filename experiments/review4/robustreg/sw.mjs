import * as N from '../lib/new.mjs';import * as O from '../lib/old.mjs';import{rng,norm,solve}from'./lib.mjs';
const T0=Date.now(),c={},sh={};const rec=(k,ok,info)=>{(c[k]??={ok:0,BAD:0})[ok?'ok':'BAD']++;if(!ok&&(sh[k]=(sh[k]??0)+1)<=2)console.log(k,info)};
const near=(a,b,t)=>a.length===b.length&&a.every((v,i)=>v===b[i]||(isNaN(v)&&isNaN(b[i]))||Math.abs(v-b[i])<=t*Math.abs(b[i]));
const inv=A=>{const s=A.map((r,i)=>Math.sqrt(r[i]));const B=A.map((r,i)=>r.map((v,j)=>v/s[i]/s[j]));const I=A.map((_,k)=>solve(B,A.map((_,i)=>+(i===k))));return I.map((r,i)=>r.map((v,j)=>v/s[i]/s[j]))};
const mm=(A,B)=>A.map(r=>B[0].map((_,j)=>r.reduce((s,v,k)=>s+v*B[k][j],0)));
for(let s=1;Date.now()-T0<45000;s++){const r=rng(s*67867967);const n=20+Math.floor(r()*30);const sh0=[0,30,2000,45000,2.46e6][s%5],sc=[1,1e-3,1e5][Math.floor(r()*3)];const x0=Array.from({length:n},()=>norm(r)*3),z=x0.map(()=>+(r()<.5)),cl=x0.map(()=>'k'+Math.floor(r()*7)),cl2=x0.map(()=>Math.floor(r()*5));const fam=['lm','binomial','poisson','gamma'][Math.floor(r()*4)];
const w=r()<.5?x0.map(()=>fam==='binomial'?1+Math.floor(r()*3):.3+2*r()):null;const zeroW=w&&r()<.4;if(zeroW){w[2]=0;w[5]=0}
const eta=x0.map((a,i)=>.3+.15*a+.4*z[i]);const y=eta.map(e=>fam==='lm'?e+norm(r)*(.4+r()):fam==='binomial'?+(r()<1/(1+Math.exp(-e))):fam==='poisson'?N.qpois(r(),Math.exp(e)):Math.exp(e)*N.qgamma(r(),3)/3);
const x=x0.map(a=>(a+sh0)*sc);const inter=r()<.3;const mk=inter?a=>[1,a[0],a[1],a[0]*a[1]]:a=>[1,a[0],a[1]];
const X=x.map((a,i)=>mk([a,z[i]]).slice(1)),X0=x0.map((a,i)=>mk([a,z[i]]));const P=X0[0].length;
const S=Array.from({length:P},(_,j)=>j); // map: b on X = C b0 : slope rows only compare
let f;try{f=fam==='lm'?N.lm(X,y,w?{weights:w}:{}):N.glm(X,y,{family:fam==='gamma'?'Gamma':fam,...(fam==='gamma'?{link:'log'}:{}),...(w?{weights:w}:{}),epsilon:1e-13,maxit:100})}catch(e){rec('fit '+e.message.slice(0,50)+sh0,false,s);continue}
if(f.converged===false)continue;if(fam==='binomial'&&f.fittedValues.some(v=>v<1e-3||v>1-1e-3))continue;const W0=w??y.map(()=>1);const keep=y.map((_,i)=>i).filter(i=>W0[i]>0);
const mu=f.fittedValues;const V=mu.map(m=>fam==='lm'?1:fam==='binomial'?m*(1-m):fam==='poisson'?m:m*m);const D=mu.map((m,i)=>fam==='lm'?1:fam==='binomial'?V[i]:m);
const Wk=mu.map((m,i)=>W0[i]*D[i]**2/V[i]);const sc1=mu.map((m,i)=>W0[i]*(y[i]-m)*D[i]/V[i]);
const A=inv(X0[0].map((_,a)=>X0[0].map((_,b)=>keep.reduce((q,i)=>q+Wk[i]*X0[i][a]*X0[i][b],0))));
const h=X0.map((q,i)=>Wk[i]*q.reduce((u,v,a)=>u+v*A[a].reduce((t,e,b)=>t+e*q[b],0),0));
const nn=keep.length;const HC=(om)=>{const M=X0[0].map((_,a)=>X0[0].map((_,b)=>keep.reduce((q,i)=>q+om(i)*X0[i][a]*X0[i][b],0)));return mm(mm(A,M),A)};
const tr=(C)=>{ // slopes on X: x=(x0+sh)sc ; z coefficient involves interaction
 const J=S.map(()=>S.map(()=>0));J[1][1]=1/sc;J[2][2]=1;if(inter){J[3][3]=1/sc;J[2][3]=-sh0}J[0][0]=1;J[0][1]=-sh0;const Jt=S.map((_,a)=>S.map((_,b)=>J[b][a]));return mm(mm(J,C),Jt)};
const se=C=>C.map((q,i)=>Math.sqrt(q[i]));const tol=sh0>=45000?1e-5:1e-6;
const tag=(sh0+(inter?' int':''));
const T={HC0:i=>sc1[i]**2,HC1:i=>sc1[i]**2*nn/(nn-P),HC2:i=>sc1[i]**2/(1-h[i]),HC3:i=>sc1[i]**2/(1-h[i])**2,HC4:i=>sc1[i]**2/(1-h[i])**Math.min(4,nn*h[i]/P),const:null};
for(const t of['HC0','HC1','HC2','HC3','HC4']){if(inter&&sh0===2.46e6)break;const ref=se(tr(HC(T[t])));let got;try{got=se(N.vcovHC(f,{type:t}).vcov)}catch(e){rec('HC '+e.message,false,s);continue}rec('HC '+tag+(zeroW?' w0':'')+(sh0>40000?fam:''),near(got,ref,tol),[s,t,fam,got,ref])}
// CL
{const gs=(key)=>{const m={};keep.forEach(i=>(m[key(i)]??=[]).push(i));return Object.values(m)};const meat=g=>{const U=g.map(R=>X0[0].map((_,a)=>R.reduce((q,i)=>q+sc1[i]*X0[i][a],0)));return S.map((_,a)=>S.map((_,b)=>U.reduce((q,u)=>q+u[a]*u[b],0)))};
const g1=gs(i=>cl[i]);const G=g1.length;const ref=se(tr(mm(mm(A,meat(g1)),A)));const k=G/(G-1);if(!(inter&&sh0===2.46e6)){const got=se(N.vcovCL(f,{cluster:cl,type:'HC0',cadjust:true}).vcov);rec('CL '+tag,near(got,ref.map(v=>v*Math.sqrt(k)),tol),[s,fam,got,ref.map(v=>v*Math.sqrt(k))]);
 const g1b=se(N.vcovCL(f,{cluster:cl,type:'HC1',cadjust:true}).vcov);rec('CL1 '+tag,near(g1b,ref.map(v=>v*Math.sqrt(k*(nn-1)/(nn-P))),tol),[s,fam,g1b]);
 // two-way
 const g2=gs(i=>cl2[i]),g12=gs(i=>cl[i]+'|'+cl2[i]);const adj=q=>q.length/(q.length-1);const m1=meat(g1),m2=meat(g2),m12=meat(g12);const M=S.map((_,a)=>S.map((_,b)=>adj(g1)*m1[a][b]+adj(g2)*m2[a][b]-adj(g12)*m12[a][b]));const rv=tr(mm(mm(A,M),A)).map((q,i)=>q[i]);const gv=N.vcovCL(f,{cluster:[cl,cl2],type:'HC0'}).vcov.map((q,i)=>q[i]);rec('CL2way '+tag,near(gv,rv,tol*300),[s,fam,gv,rv])}}
// svyglm
if(w&&!zeroW&&(fam==='lm'||fam==='binomial'||fam==='poisson')&&!inter){const sv=N.svyglm(X,y,{weights:w,family:fam==='lm'?'gaussian':fam,epsilon:1e-13,maxit:100});const ref=se(tr(HC(T.HC0))).map(v=>v*Math.sqrt(n/(n-1)));rec('svy '+tag,near(sv.se,ref,tol),[s,fam,sv.se,ref]);
 const Xm=[...X];Xm.splice(3,0,[NaN,1]);const ym=[...y];ym.splice(3,0,1);const wm=[...w];wm.splice(3,0,2);const s2=N.svyglm(Xm,ym,{weights:wm,family:fam==='lm'?'gaussian':fam,epsilon:1e-13,maxit:100});rec('svy miss',near(s2.se,sv.se,1e-7)&&near(s2.pValue,sv.pValue,1e-6),s);
 const Xa=X.map(q=>[q[0],q[1],1-q[1]]);const s3=N.svyglm(Xa,y,{weights:w,family:fam==='lm'?'gaussian':fam});rec('svy alias '+sh0,near(s3.se.slice(0,3),sv.se,1e-3)&&isNaN(s3.se[3]),[s,s3.se,sv.se,s3.dfResidual,sv.dfResidual])}
}
console.log(c)
