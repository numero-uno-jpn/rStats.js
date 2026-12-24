import {N,M,O,rng,best,q,gUN,term} from "./h.mjs";import {cor,eig} from "./gen.mjs";
const s=12,u=rng(s*7+3),J=u()<.2?4:3,m=6+Math.floor(u()*9);
const y=[],V=[],lv=[],st=[];const sdv=u()<.5?.5:.15;const L=Array.from({length:J},(_,i)=>Array.from({length:i+1},()=>u.n()*sdv));
for(let i=0;i<m;i++){const z=Array.from({length:J},()=>u.n());for(let l=0;l<J;l++){if(u()<.25)continue;const v=.02+.1*u();y.push(+(L[l].reduce((a,b,c)=>a+b*z[c],0)+Math.sqrt(v)*u.n()).toFixed(3));V.push(+v.toFixed(3));lv.push(l);st.push(i);}}
console.log(JSON.stringify({y,V,lv,st}));
const o={random:"~ lv | st",struct:"UN",data:{lv:lv.map(l=>"L"+l),st:st.map(i=>"s"+i)},method:"REML"};const X=y.map(()=>[1]);
const f=N.rmaMv(y,V,o);console.log(f.tau2,f.rho,f["fit.stats"].REML.ll);
for(const l of[N,M,O]){const g=l.rmaMv(y,V,o);const a=performance.now();console.log(g["fit.stats"].REML.ll,JSON.stringify(l.confintRmaMv(g,{rho:1}).random),performance.now()-a);}
for(const x of [-.9,-.6,0,.1,.3,.5,.6046,.8,.95,.99]){const b=best({y,V,X},[{struct:"UN",J,inner:lv,outer:st,fix:{rho:[0,1],v:x}}],"REML",rng(5),40);
 const G=gUN(J,{rho:[0,1],v:x}).G(b.x),tau2=G.map((r,i)=>r[i]),rho=[];for(let i=0;i<J;i++)for(let j=i+1;j<J;j++)rho.push(G[i][j]/Math.sqrt(tau2[i]*tau2[j]));
 const at=q(()=>N.rmaMv(y,V,{...o,tau2,rho}));const p=q(()=>N.profileRmaMv(f,{rho:1,xlim:[x,x+1e-9],steps:2}).ll[0]);const pm=q(()=>M.profileRmaMv(M.rmaMv(y,V,o),{rho:1,xlim:[x,x+1e-9],steps:2}).ll[0]);
 const po=q(()=>N.rmaMv(y,V,{...o,rho:[x,null,null,null,null,null]})["fit.stats"].REML.ll);
 const h={};b.all.forEach(f=>{const k=f.toFixed(2);h[k]=(h[k]??0)+1});
 console.log(x,"own",b.f.toFixed(4),"lib@own",at.err??at["fit.stats"].REML.ll.toFixed(4),"profN",p,"profM",pm,"rmaMv fixed",po,"tau",tau2.map(v=>v.toFixed(3)).join(),"rho",rho.map(v=>v.toFixed(3)).join(),JSON.stringify(h));}
