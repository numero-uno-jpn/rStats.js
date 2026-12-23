import {N,O,rng,q} from "./h.mjs";import {cor,eig} from "./gen.mjs";
const u=rng(9),t0=Date.now(),cnt={};let sh=0;const cnt2={};
while(Date.now()-t0<50000){const J=4+Math.floor(u()*2),rank=2+Math.floor(u()*(J-2)),dg=[2,3,4,6,8,99][Math.floor(u()*6)];const B=Array.from({length:J},()=>Array.from({length:rank},()=>u.n())),nn=B.map(b=>Math.hypot(...b));
 let rho=[];for(let i=0;i<J;i++)for(let j=i+1;j<J;j++)rho.push(Math.max(-1,Math.min(1,B[i].reduce((a,b,c)=>a+b*B[j][c],0)/nn[i]/nn[j])));
 const nfree=1+Math.floor(u()*2);const free=new Set();while(free.size<nfree)free.add(Math.floor(u()*rho.length));
 const sub=rho.map((v,i)=>free.has(i)?null:dg===99?v:+v.toFixed(dg));
 const y=[],V=[],lv=[],st=[];for(let i=0;i<5;i++)for(let l=0;l<J;l++){y.push(+u.n().toFixed(2));V.push(.05);lv.push("L"+l);st.push("s"+i);}
 const f=q(()=>N.rmaMv(y,V,{random:"~ lv | st",struct:"UN",data:{lv,st},rho:sub,tau2:Array(J).fill(.5)}));
 const lam=eig(cor(J,rho.map((v,i)=>dg===99?v:+v.toFixed(dg))))[0],need=1-1/(1-Math.min(0,lam));
 const by=f.err?null:sub.reduce((b,v,i)=>v!==null&&Math.abs(v)>.2?f.rho[i]/v:b,1);
 const k=`J${J} rank${rank} free${nfree} dig${dg}`;const c=cnt[k]??=[0,0,0];c[0]++;if(f.err)c[1]++;else if(1-by>need+1e-5)c[2]++;
 if((f.err||(1-by>need+1e-3))&&sh++<14)console.log(k,f.err??("factor "+by+" enough "+(1-need)),JSON.stringify(sub),"full",JSON.stringify(rho.map(v=>+v.toFixed(4))));}
for(const k of Object.keys(cnt).sort())if(cnt[k][1]||cnt[k][2])console.log(k,"n/err/overshrunk",cnt[k].join("/"));console.log(Object.values(cnt).reduce((a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],[0,0,0]));
