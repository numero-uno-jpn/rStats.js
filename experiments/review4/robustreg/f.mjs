import * as N from '../lib/new.mjs';import * as O from '../lib/old.mjs';import{rng,norm}from'./lib.mjs';
const T0=Date.now(),c={},sh={};
const lim=(L,f,d,tau,level,w)=>{const fit=L.rq(f,d,{tau,...(w?{weights:w}:{})});return{b:Object.values(fit.coefficients),l:L.rqSummary(fit,{se:'rank',level}).coefficients.map(c=>[c.lower,c.upper])}};
const eq=(p,q)=>p===q||Math.abs(p-q)<1e-5*(1+Math.abs(q));
for(let s=1;Date.now()-T0<55000;s++){const r=rng(s*15485863);const n=10+Math.floor(r()*30),tied=r()<.6;const v=()=>tied?Math.floor(r()*5):norm(r);
const x=Array.from({length:n},v),z=x.map(()=>r()<.5?v():Math.floor(r()*2)),y=x.map(a=>a+v());const tau=[.25,.5,.75,.2713,.5123][s%5];const level=.9;const w=r()<.25?x.map(()=>1+Math.floor(r()*2)):undefined;const f='y~x+z';
let A;try{A=lim(N,f,{x,y,z},tau,level,w)}catch(e){continue}
const p=x.map((_,i)=>i);for(let i=n-1;i>0;i--){const j=Math.floor(r()*(i+1));[p[i],p[j]]=[p[j],p[i]]}const q=a=>a&&p.map(i=>a[i]);
const TR={perm:[{x:q(x),y:q(y),z:q(z)},q(w),[1,1,1]],sh2000:[{x:x.map(a=>a+2000),y,z},w,[0,1,1]],sh45000:[{x:x.map(a=>a+45000),y,z},w,[0,1,1]],sh246e4:[{x:x.map(a=>a+2460000),y,z},w,[0,1,1]],x1e6:[{x:x.map(a=>a*1e6),y,z},w,[1,1e-6,1]],'x-6':[{x:x.map(a=>a*1e-6),y,z},w,[1,1e6,1]],'y-6':[{x,y:y.map(a=>a*1e-6),z},w,[1e-6,1e-6,1e-6]],y6:[{x,y:y.map(a=>a*1e6),z},w,[1e6,1e6,1e6]],y45000:[{x,y:y.map(a=>a+45000),z},w,[0,1,1]],'-x':[{x:x.map(a=>-a),y,z},w,[1,-1,1]],both:[{x:x.map(a=>a+45000),y,z:z.map(a=>a+2000)},w,[0,1,1]],ms:[{x:x.map(a=>1.6e12+a*5e10),y,z},w,[0,2e-11,1]]};
for(const t in TR){const[d,ww,k]=TR[t];for(const[l,L]of[['new',N],['old',O]]){if(l==='old'&&s%3)continue;let res;let B;try{B=lim(L,f,d,tau,level,ww);res='ok';for(let j=0;j<3;j++){if(!k[j])continue;let a=B.l[j].map(u=>u/k[j]);if(k[j]<0)a=[a[1],a[0]];if(!eq(B.b[j]/k[j],A.b[j])){res='coefdiff';break}if(!eq(a[0],A.l[j][0])||!eq(a[1],A.l[j][1]))res='LIMDIFF'}}catch(e){res='ERR '+e.message.slice(0,40)}
const key=[l,t,tied?'tied':'cont',s%5<3&&s%5>=0?'tau/4':'tauirr'].join(' ');(c[key]??={});c[key][res]=(c[key][res]??0)+1;if(l==='new'&&res!=='ok'&&res!=='coefdiff'&&(sh[t+res+(s%5<3)]=(sh[t+res+(s%5<3)]??0)+1)<=1&&!['x'].includes(t))console.log(s,t,res,tau,'n',n,'w',!!w,tied,JSON.stringify(A.l),JSON.stringify(B?.l))}}}
for(const k of Object.keys(c).sort())console.log(k,JSON.stringify(c[k]));
