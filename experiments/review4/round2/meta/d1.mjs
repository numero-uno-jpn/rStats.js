import * as N from '../lib/new.mjs';import{u,z,seed}from'./util.mjs';seed(3);
// which polynomials in years are dropped as redundant
for(const T of[1990,2000,2010,20000,45000])for(const deg of[2,3,4,5])for(const span of[5,10,30,60]){let c=0,n=0;for(let r=0;r<60;r++){const k=deg+6,x=Array.from({length:k},()=>Math.round((u()-.5)*span));if(new Set(x).size<deg+1)continue;n++;const f=N.rma(x.map(()=>z()),x.map(()=>.1),{mods:x.map(a=>Array.from({length:deg},(_,d)=>(a+T)**(d+1)))});if(f.p<deg+1)c++}if(c)console.log(T,deg,span,c+'/'+n)}
