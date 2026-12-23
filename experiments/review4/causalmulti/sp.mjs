import {N,O,rng,T,show,rel} from "./u.mjs";const u=rng(61);const st={},ex={};const b=k=>st[k]=(st[k]??0)+1;
for(let it=0;it<5000;it++){const n=2+u.i(8);let x=0;const X=Array.from({length:n},()=>x+=[1,.1+u()*3][it%2]),dec=it%3==0;let y=0;const Y=Array.from({length:n},()=>y+=(u()<.25?0:u.i(20))*(it%5==0&&u()<.5?-1:1)*(dec?-1:1));
 for(const [s,o] of [[1,0],[1e-6,0],[1e6,45000]]){const f=N.splinefun(X,Y.map(v=>v*s+o),{method:"monoH.FC"});b("n");
 for(let k=0;k<n-1;k++){const g=Array.from({length:41},(_,i)=>X[k]+(X[k+1]-X[k])*i/40),v=f(g),d=Y[k+1]-Y[k];const tol=1e-9*Math.max(1,...Y.map(Math.abs))*s+(o?1e-9*o:0);let bad=false;for(let i=1;i<41;i++)if((v[i]-v[i-1])*Math.sign(d)<-tol||(d===0&&Math.abs(v[i]-v[0])>tol))bad=true;if(bad){b("nonmono new");ex.m??=[X,Y,s,o,k]}}
 // reversal symmetric knots interpolation & slopes same as old when old is monotone
 const fo=O.splinefun(X,Y.map(v=>v*s+o),{method:"monoH.FC"});const g=Array.from({length:50},(_,i)=>X[0]+(X[n-1]-X[0])*i/49);if(f(g).some((v,i)=>Math.abs(v-fo(g)[i])>1e-9*(Math.abs(v)+s)))b("changed vs old");}}
show(T(()=>N.splinefun([1,2,3],[1,4,9],{method:"n"})([2,NaN],{deriv:3})),T(()=>N.splinefun([1,2,3],[1,4,9])([2,null,""],{deriv:3})));
// polyroot from roots
const mulp=(rs)=>rs.reduce((c,r)=>{const o=Array(c.length+1).fill(0);c.forEach((v,i)=>{o[i]-=v*r;o[i+1]+=v});return o},[1]);
for(let it=0;it<3000;it++){const n=2+u.i(5),mult=it%4==0;const rs=Array.from({length:n},()=>+(u.n()*3).toFixed(it%3));if(mult)rs[1]=rs[0];if(it%4==1)rs[1]=rs[0]*(1+[1e-3,1e-2,5e-2][u.i(3)]);const sc=10**(u.i(7)-3);const c=mulp(rs).map(v=>v*sc);for(const [L,nm] of [[N,"new"],[O,"old"]]){const r=T(()=>L.polyroot(c));if(typeof r=="string"){b("poly err "+nm);continue}
 const fw=r.re.slice().map((v,i)=>[v,r.im[i]]);let e=0;for(const z of rs){let k=0,bd=1/0;fw.forEach((q,i)=>{const d=Math.hypot(q[0]-z,q[1]);if(d<bd){bd=d;k=i}});e=Math.max(e,bd/(Math.abs(z)+1e-3));fw.splice(k,1)}b("poly "+nm+(e>1e-2?" >1e-2":e>1e-3?" >1e-3":e>1e-5?" >1e-5":" ok"));if(e>1e-2&&nm=="new"){ex.poly??=[rs,c,r,e]}}}
show("grad",N.grad(x=>1e-25*x[0]+x[1],[1,1]),N.grad(x=>x[0]**3+x[1],[0,1]),N.grad(x=>(x[0]-1)**2+x[1]*1e-22,[1,1]));
show("barylag",N.barylag([1,2,3],[1e-300,4e-300,9e-300],[2.5,1]),N.barylag([1,2,3],[1e-310,4e-310,9e-310],[2.5]),N.barylag([1e5,2e5,3e5,4e5],[1,4,9,16],[2.5e5]));
show(st);for(const k in ex)show(k,...ex[k]);
