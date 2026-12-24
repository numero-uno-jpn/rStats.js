import{N,O,U,G,T,f6,seed,rd,ad,solve}from'./h.mjs';
seed(51);let msg={};const say=(k,...a)=>{msg[k]=(msg[k]||0)+1;if(msg[k]<3)console.log(k,...a)};
const lim=Date.now()+45000;let it=0;
while(Date.now()<lim){it++;const n=20+Math.floor(U()*30);const x=Array.from({length:n},()=>+(U()*10).toFixed(U()<.3?0:2)),y=x.map(v=>Math.sin(v)+.3*G()),w=x.map(()=>[1,2,.5,4][Math.floor(U()*4)]);if(U()<.3)y[4]=30;
 // loess: large span weighted = polynomial lm
 for(const degree of[1,2]){const f=T(()=>N.loess(x,y,{span:1e9,degree,weights:w,surface:'direct'}));const X=x.map(v=>degree==1?[v]:[v,v*v]);const g=N.lm(X,y,{weights:w});const sg=Math.sqrt(g.residuals.reduce((a,e,i)=>a+w[i]*e*e,0)/(n-degree-1));if(f.err)say('loessErr',f.err);else{if(ad(f.fitted,g.fittedValues)>1e-4)say('loess fit',ad(f.fitted,g.fittedValues));if(Math.abs(f.s/sg-1)>1e-5)say('loess s',f.s,sg);
  const p=N.predictLoess(f,[2,5],{se:true});const A=X.map(r=>[1,...r]);const M=A[0].map((_,i)=>A[0].map((_,j)=>A.reduce((a,r,k)=>a+w[k]*r[i]*r[j],0)));const Vi=solve(M,M.map((_,i)=>M.map((_,j)=>+(i==j)))).X;const se=[2,5].map(v=>{const r=[1,v,v*v].slice(0,degree+1);return sg*Math.sqrt(r.reduce((a,q,i)=>a+q*r.reduce((b,u,j)=>b+Vi[i][j]*u,0),0))});if(rd(p.se,se)>1e-4)say('loess se',f6([p.se,se]))}}
 // loess invariances: scale/shift/order for symmetric
 const o={span:[.4,.75][it%2],degree:it%3,family:it%4<2?'symmetric':'gaussian'};const f=T(()=>N.loess(x,y,o)),g0=T(()=>O.loess(x,y,o));if(!f.err){for(const[nm,xx,yy,back]of[['x+45000',x.map(v=>v+45000),y,v=>v],['x*1e6',x.map(v=>v*1e6),y,v=>v],['y*1e6',x,y.map(v=>v*1e6),v=>v/1e6],['y+2000',x,y.map(v=>v+2000),v=>v-2000],['y*1e-6',x,y.map(v=>v*1e-6),v=>v*1e6]]){const h=T(()=>N.loess(xx,yy,o));if(h.err)say('L'+nm,h.err);else{const d=ad(h.fitted.map(back),f.fitted);if(d>1e-5)say('loess '+nm,JSON.stringify(o),d)}}
  const perm=x.map((_,i)=>i).sort((a,b)=>(a*7919%n)-(b*7919%n));const h=T(()=>N.loess(perm.map(i=>x[i]),perm.map(i=>y[i]),o));if(!h.err&&ad(h.fitted,perm.map(i=>f.fitted[i]))>1e-7)say('loess perm',JSON.stringify(o),ad(h.fitted,perm.map(i=>f.fitted[i])));
  if(!g0.err&&ad(f.fitted,g0.fitted)>1e-6)say('loess old',JSON.stringify(o),ad(f.fitted,g0.fitted),y[4])}
 // supsmu
 for(const wt of[undefined,w]){const s=T(()=>N.supsmu(x,y,{wt})),s0=T(()=>O.supsmu(x,y,{wt}));for(const[nm,xx,yy,back]of[['x+2000',x.map(v=>v+2000),y,v=>v],['x*1e6',x.map(v=>v*1e6),y,v=>v],['y+2000',x,y.map(v=>v+2000),v=>v-2000]]){const h=T(()=>N.supsmu(xx,yy,{wt}));if(s.err||h.err)say('supErr',s.err);else if(ad(h.y.map(back),s.y)>1e-5)say('supsmu '+nm,!!wt,ad(h.y.map(back),s.y))}if(ad(s.y,s0.y)>1e-7)say('supsmu old',!!wt,ad(s.y,s0.y))}
 {const u=T(()=>N.supsmu(x,y,{wt:x.map(()=>1)})),v=N.supsmu(x,y);if(ad(u.y,v.y)>1e-6)say('sup unit wt',ad(u.y,v.y))}
 // spec
 const z=y;for(const op of[{},{detrend:false,demean:true},{detrend:false,demean:false},{spans:[3,3]}]){const a=N.specPgram(z,op);const b=O.specPgram(z,op);if(rd(a.spec[0]??a.spec,b.spec[0]??b.spec)>1e-9)say('spec old',JSON.stringify(op));if(op.demean!==false||op.detrend!==false){const c=N.specPgram(z.map(v=>v+45000),op);if(ad(c.spec[0],a.spec[0])>1e-6)say('spec shift',JSON.stringify(op),ad(c.spec[0],a.spec[0]));const d=N.specPgram(z.map(v=>v*1e6),op);if(rd(d.spec[0].map(v=>v/1e12),a.spec[0])>1e-8)say('spec scale')}}
 const cp=N.cpgram(z),c2=N.cpgram(z.map(v=>v*1e6+2e9));const kk=Object.keys(cp).find(k=>Array.isArray(cp[k])&&k!=='x'&&k!=='freq');if(ad(cp[kk],c2[kk])>1e-6)say('cpgram',kk,ad(cp[kk],c2[kk]));
 // smoothSpline scale
 const ux=x.map((v,i)=>v+i*.01);const s=T(()=>N.smoothSpline(ux,y)),s2=T(()=>N.smoothSpline(ux,y.map(v=>v*2**300))),s3=T(()=>N.smoothSpline(ux,y.map(v=>v*1e6)));if(!s.err){if(s2.err||rd(s2.fitted.map(v=>v/2**300),s.fitted)>1e-6)say('spline 2^300',s2.err);if(rd(s3.fitted.map(v=>v/1e6),s.fitted)>1e-3)say('spline 1e6')}
 // cvLm
 const X=x.map((v,i)=>[v,45000+i]);const cv=N.cvLm(X,y);let ss=0;for(let i=0;i<n;i++){const k=X.map((_,j)=>j).filter(j=>j!==i);const m=N.lm(k.map(j=>[x[j],j]),k.map(j=>y[j]),{});ss+=(y[i]-m.coefficients[0]-m.coefficients[1]*x[i]-m.coefficients[2]*i)**2}if(Math.abs(cv.CV/(ss/n)-1)>1e-6)say('cvLm',cv.CV,ss/n);
 // ar mle order>12 & burg vs shift
}
console.log(it,msg)
