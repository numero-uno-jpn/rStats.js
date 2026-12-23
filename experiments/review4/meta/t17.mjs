import {N,O,rng,tr,inv,rel} from './h.mjs';
const R=rng(14);let c={};const note=(k,s)=>{c[k]=(c[k]||0)+1;if(c[k]<=2)console.log(k,s)};
// 1. confintRmaMv units + vs profile definition
let t0=Date.now();
while(Date.now()-t0<25000){const S=R.i(4,8),y=[],v=[],cl=[],x=[];const T=[0,.05,.5][R.i(0,2)];for(let s=0;s<S;s++){const m=R.i(1,3),u=R.n()*Math.sqrt(T);for(let j=0;j<m;j++){const w=Math.exp(R.n()-3);v.push(w);y.push(u+Math.sqrt(w)*R.n());cl.push(s);x.push(R.n())}}
 const m=['REML','ML'][R.i(0,1)];const F=(u)=>N.rmaMv(y.map(z=>z*u),v.map(z=>z*u*u),{random:'~1|cl',data:{cl},method:m});const a=N.confintRmaMv(F(1),{sigma2:1}).random[0];
 for(const u of [1e-6,3e-4,1e-3,2e-3,1e-2,1e6]){const b=tr(()=>N.confintRmaMv(F(u),{sigma2:1}).random[0]);if(typeof b==='string'){note('ci '+b,u);continue}for(const q of ['estimate','ci.lb','ci.ub'])if(Math.abs(a[q]-b[q]/u/u)>1e-4*(a['ci.ub']))note(`confintMv u=${u} ${q}`,JSON.stringify([a,b['ci.lb']/u/u,b['ci.ub']/u/u,b.estimate/u/u]))}
 // one obs per level: compare with confintRma PL
 const id=y.map((_,i)=>i);const g=N.rmaMv(y,v,{random:'~1|id',data:{id},method:m}),r=N.rma(y,v,{method:m,control:{threshold:1e-12}});if(Math.abs(g.sigma2[0]-r.tau2)<1e-6){const p=N.confintRmaMv(g).random[0],q=N.confintRma(r,{type:'PL'}).random.rows[0];if(Math.abs(p['ci.ub']-q['ci.ub'])>1e-5*(1+q['ci.ub'])||Math.abs(p['ci.lb']-q['ci.lb'])>1e-5)note('confintMv vs PL',JSON.stringify([p,q,y,v,m]))}
 // rmaMv moderators units
 const big=x.map(z=>Math.round((z+4)*3e6));const A=tr(()=>N.rmaMv(y,v,{mods:big,random:'~1|cl',data:{cl}})),B=tr(()=>N.rmaMv(y,v,{mods:big.map(z=>z/1e6),random:'~1|cl',data:{cl}}));if(typeof A==='string'||typeof B==='string'){if(A!==B)note('mv pop '+A,'')}else if(Math.abs(A.zval[1]-B.zval[1])>1e-4)note('mv pop differ',JSON.stringify([A.zval,B.zval]));
 const mm=big.map((z,i)=>[z,i%3]);const C=tr(()=>N.rmaMv(y,v,{mods:mm,random:'~1|cl',data:{cl}})),D=tr(()=>N.rmaMv(y,v,{mods:mm.map(r=>[r[0]/1e6,r[1]]),random:'~1|cl',data:{cl}}));if(typeof C==='string'||typeof D==='string'){if(C!==D)note('mv pop2 '+C,'')}else if(Math.abs(C.zval[1]-D.zval[1])>1e-4)note('mv pop2 differ',JSON.stringify([C.zval,D.zval]));
}
console.log(c);
// 2. J / BJ intervals, k=3, unequal: vs convolution
const Pex=(q,l1,l2)=>{let s=0;const M=40000,Z=9;for(let i=0;i<M;i++){const z=(i+.5)*Z/M,x=q-Math.min(l1,l2)*z*z;if(x>0)s+=2*N.dnorm(z)*Z/M*N.pchisq(x/Math.max(l1,l2),1)}return s};
for(const se of [[.03,.3,1],[.05,.5,.9],[.02,.4,.5],[.1,.2,.4]]){const y=[.2,.9,1.6].map(z=>z);for(const mt of ['J','BJ'])for(const l of [N,O]){const m=l.metagen(y,se,{methodTau:'DL',methodTauCi:mt});const a=mt==='J'?se.map(s=>1/s):se.map(s=>1/s/s);const sa=a.reduce((p,q)=>p+q),mu=a.reduce((p,w,i)=>p+w*y[i],0)/sa,Q=a.reduce((p,w,i)=>p+w*(y[i]-mu)**2,0);
 const pr=t=>{const V=se.map(s=>s*s+t);// eigen of V^.5 A V^.5 2 nonzero: trace, sum of 2x2 minors
  const A=a.map((_,i)=>a.map((_,j)=>((i===j?a[i]:0)-a[i]*a[j]/sa)*Math.sqrt(V[i]*V[j])));const tr1=A[0][0]+A[1][1]+A[2][2];let m2=0;for(const[i,j]of[[0,1],[0,2],[1,2]])m2+=A[i][i]*A[j][j]-A[i][j]*A[j][i];const d=Math.sqrt(Math.max(0,tr1*tr1/4-m2));return Pex(Q,tr1/2+d,m2/(tr1/2+d))};
 console.log(mt,l===N?'new':'old',se.join(),'ci',m['lower.tau2'],m['upper.tau2'],'P at bounds (want .975,.025)',m['lower.tau2']>0?pr(m['lower.tau2']):'0',m['upper.tau2']>0?pr(m['upper.tau2']):0)}}
