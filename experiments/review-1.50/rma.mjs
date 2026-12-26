import{O,N,R,g,arr}from'./lib.mjs';
const T=300;for(const pm of[0,1,2,3])for(const e of[1e-9,1e-10,1e-11,1e-12,1e-14]){let bad=0,old=0,reml=0,oreml=0,gateGarbage=0;for(let i=0;i<T;i++){const k=12,y=arr(k,()=>g()),v=arr(k,()=>.05+R()*.2),x=arr(k,()=>arr(pm,()=>g()));const w=v.slice();v[0]=1e-6;w[0]=e;const o=m=>pm?{mods:x,method:m}:{method:m};
 const q=N.rma(y,v,o('DL')).QE,n=N.rma(y,w,o('DL')).QE,ol=O.rma(y,w,o('DL')).QE;const b=Math.abs(n/q-1)>.01;if(b)bad++;if(Math.abs(ol/q-1)>.01)old++;
 const f=N.rma(y,v,o('REML')).tau2;if(Math.abs(N.rma(y,w,o('REML')).tau2-f)>1e-3)reml++;if(Math.abs(O.rma(y,w,o('REML')).tau2-f)>1e-3)oreml++;
 if(b){const X=x.map(r=>[1,...r]),W=w.map(a=>w[0]/a),p=pm+1;const A=arr(p,a=>arr(p,c=>X.reduce((s,r,i)=>s+W[i]*r[a]*r[c],0)));const C=N.solve(A);const m=C.rows??C;const h=X.map(r=>r.reduce((s,z,a)=>s+z*r.reduce((t,u,c)=>t+u*m[a][c],0),0));const tr=W.reduce((s,a,i)=>s+a-a*a*h[i],0);if(Math.abs(tr)>2**-20)gateGarbage++}}
 console.log('mods',pm,'var ratio',e,'QE bad new/old',bad,old,'REML tau2 bad new/old',reml,oreml,'garbage trace above gate',gateGarbage)}
const y=[],s=0;
