import * as N from '../lib/new.mjs';import * as M from '../lib/mid.mjs';import * as O from '../lib/old.mjs';import{gls}from'./util.mjs';
const A=[-1.927,-0.369,0.109,-2.303,0.074,-0.079,-1.151,1.549,3.383,1.792,-0.653,-0.508,0.633,0.054,0.274],Av=[0.0608,0.00538,0.014,1.78,0.00524,0.149,1.55,0.117,1.19,0.0202,0.00889,3,0.00209,0.262,0.0633],Ad={id:["g0","g1","g1","g2","g2","g3","g3","g4","g4","g4","g5","g5","g5","g6","g6"],inn:[2,1,2,1,2,1,3,1,2,3,1,2,3,2,3]};
const B=[-0.222,0.17,-0.791,-0.748,-0.099,0.565,-0.021,-0.049,-0.439,-0.881,-0.303,-1.045,-0.029,1.01,0.049,-1.499,0.445,-0.461,-0.072,1.474,0.143,0.166],Bv=[0.00113,0.059,2.09,0.142,0.894,0.767,0.0238,0.008,0.0443,0.496,0.0564,0.0202,0.00396,0.754,0.112,4.03,0.0809,0.342,0.00989,11.8,0.00456,0.0198],Bd={id:["g0","g0","g0","g1","g1","g1","g1","g2","g2","g2","g2","g3","g3","g3","g3","g4","g4","g4","g5","g5","g5","g5"],inn:[1,3,4,1,2,3,4,1,2,3,4,1,2,3,4,1,3,4,1,2,3,4]};
const own=(y,v,d,t,r)=>gls(y,y.map(()=>[1]),y.map((_,i)=>y.map((_,j)=>(i===j?v[i]:0)+(d.id[i]===d.id[j]?(d.inn[i]===d.inn[j]?t:t*r):0))),true).ll+.5*Math.log(y.length);
const sup=(f,lo,hi,log)=>{let b=-1e9,a=0;for(let i=0;i<=4000;i++){const t=log?lo*(hi/lo)**(i/4000):lo+(hi-lo)*i/4000;const l=f(t);if(l>b){b=l;a=t}}return[a,b]};
for(const[nm,L]of[['new',N],['mid',M],['old',O]]){
 const o={random:'~ inn | id',struct:'CS'};
 const f=L.rmaMv(A,Av,{...o,data:Ad});console.log(nm,f.tau2,f.rho,'profile rho .99999',L.profileRmaMv(f,{rho:1,steps:[.95,.99,.99999]}).ll,L.confintRmaMv(f,{rho:1}).random[0]);
 const g=L.rmaMv(B,Bv,{...o,data:Bd});console.log(nm,g.tau2,g.rho,'profile tau2',L.profileRmaMv(g,{tau2:1,steps:[.2,.3,.398979076]}).ll,L.confintRmaMv(g,{tau2:1}).random[0]);}
console.log('own sup over tau2 at rho',[.95,.99,.99999].map(r=>sup(t=>own(A,Av,Ad,t,r),1e-6,100,true)));
console.log('own sup over rho at tau2',[.2,.3,.398979076].map(t=>sup(r=>own(B,Bv,Bd,t,r),-1/3+1e-9,1,false)));
