import * as N from '../lib/new.mjs';import * as M from '../lib/mid.mjs';import * as O from '../lib/old.mjs';import{u,z,seed,llt,rel}from'./util.mjs';
seed(+process.argv[2]||1);const T0=Date.now();let n=0,cnt={};const ex={};
const note=(k,o)=>{cnt[k]=(cnt[k]||0)+1;(ex[k]??=[]).length<2&&ex[k].push(o)};
while(Date.now()-T0<45000){n++;const k=2+Math.floor(u()*8),p=u()<.6||k<5?1:2;const unit=10**(Math.floor(u()*9)-4),sp=u()*2.5;
const v=Array.from({length:k},()=>+(10**(sp*z()*.8-1)).toPrecision(4)*unit*unit);const y=v.map(a=>(Math.sqrt(a)*z()+ (u()<.5?.5*z()*unit:0)));
const X=y.map(()=>p===1?[1]:[1,Math.round(z()*10)/10]);const reml=u()<.5;
const o={method:reml?'REML':'ML',...(p>1?{mods:X.map(r=>[r[1]])}:{})};if(p>1&&new Set(X.map(r=>r[1])).size<2)continue;
const top=4*(y.reduce((s,a)=>s+a*a,0)+Math.max(...v))*4;let best=llt(y,v,X,0,reml),bt=0;const lo=1e-6*Math.min(...v);
let tt=[];for(let t=lo;t<top;t*=1.05){const l=llt(y,v,X,t,reml);if(l>best){best=l;bt=t}}
if(bt>0){let a=bt/1.05,b=bt*1.05;for(let i=0;i<100;i++){const c=a+(b-a)*.382,d=a+(b-a)*.618;llt(y,v,X,c,reml)>llt(y,v,X,d,reml)?b=d:a=c}bt=(a+b)/2;best=Math.max(best,llt(y,v,X,bt,reml))}
for(const[nm,L]of[['new',N],['mid',M],['old',O]]){let f;try{f=L.rma(y,v,o)}catch(e){note(nm+' err '+e.message.slice(0,50),{y,v,o});continue}
const l=llt(y,v,X,f.tau2,reml);if(best-l>2e-5)note(nm+' short',{y,v,o,t:f.tau2,bt,d:best-l});}
let g;try{g=N.rmaMv(y,v,{random:[ '~ 1 | id'],data:{id:y.map((_,i)=>i+1)},...o})}catch(e){note('mv '+e.message.slice(0,80),{y,v,o});continue}
const l=llt(y,v,X,g.sigma2[0],reml);if(best-l>2e-5)note('mv short',{y,v,o,t:g.sigma2,bt,d:best-l});
}
console.log(n,cnt);console.log(JSON.stringify(ex,null,0).slice(0,5000));
