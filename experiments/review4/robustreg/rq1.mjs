import * as N from '../lib/new.mjs';import * as O from '../lib/old.mjs';import{rng,norm,brute}from'./lib.mjs';
const T0=Date.now();const cnt={};let shown={};
for(let s=1;Date.now()-T0<50000;s++){const r=rng(s*7919);const n=6+Math.floor(r()*14),kind=Math.floor(r()*5);const tied=r()<.6;const sh=[0,0,2000,45000,2.46e6][Math.floor(r()*5)];const sc=[1,1,1e-6,1e6][Math.floor(r()*4)];const ys=[1,1,1e-6,1e6][Math.floor(r()*4)],y0=[0,0,2000][Math.floor(r()*3)];
const v=()=>tied?Math.floor(r()*5):norm(r);
const x0=Array.from({length:n},v),z=Array.from({length:n},()=>kind===1?Math.floor(r()*2):v());const y=x0.map((a,i)=>(y0+a+v())*ys);
const x=x0.map(a=>(a+sh)*sc);const w=r()<.4?x0.map(()=>1+Math.floor(r()*3)):null;const tau=[.1,.25,.5,.75,.9,r()][Math.floor(r()*6)];
let X,f;const xc=x0; if(kind===0){f='y~x';X=xc.map(a=>[1,a])}else if(kind<=2){f='y~x+z';X=xc.map((a,i)=>[1,a,z[i]])}else if(kind===3){f='y~x*z';X=xc.map((a,i)=>[1,a,z[i],a*z[i]])}else{f='y~x+I(x^2)';X=xc.map(a=>[1,a,a*a])}
if(kind===4&&sh>2000)continue;
const {best}=brute(X,y,w??y.map(()=>1),tau);if(!isFinite(best))continue;
for(const m of['br','fn'])for(const[l,L]of[['new',N],['old',O]]){const k=m+l+' ';let res;try{const fit=L.rq(f,{y,x,z},{tau,method:m,...(w?{weights:w}:{})});const rho=Array.isArray(fit.rho)?fit.rho[0]:fit.rho;const sz=y.reduce((a,b)=>a+Math.abs(b),0);res=rho>best+1e-7*Math.max(best,1e-3*sz)?'NOTMIN':rho<best-1e-7*Math.max(best,1e-3*sz)?'below':'ok';if(res!=='ok'&&l==='new'&&(shown[k+res]=(shown[k+res]??0)+1)<=3)console.log(k,s,res,rho,best,f,n,tau,sh,sc,ys,tied,!!w)}catch(e){res='ERR '+e.message.slice(0,50);if(l==='new'&&(shown[k+res]=(shown[k+res]??0)+1)<=2)console.log(k,s,res,f,n,tau,sh,sc,ys,tied,!!w)}
cnt[k+res]=(cnt[k+res]??0)+1}}
console.log(cnt);
