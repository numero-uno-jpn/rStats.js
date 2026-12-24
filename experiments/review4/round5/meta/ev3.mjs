import {N,M,O,rng,q} from "./h.mjs";
const s=1000,u=rng(s*19+5),m=6+Math.floor(u()*6),J=3,sig=u()<.6;const y=[],V=[],x=[],st=[],lv=[];for(let i=0;i<m;i++){const b=u.n()*.5;for(let l=0;l<J;l++){if(u()<.2)continue;const v=.02+.1*u();lv.push(l);st.push(i);x.push(+(u()*10).toFixed(1));y.push(+(b*sig+.6*Math.sin(x.at(-1))+Math.sqrt(v)*u.n()).toFixed(3));V.push(+v.toFixed(3));}}
const S=process.argv[2]??"SPEXP+UN,SPLIN+HCS,SPGAU+DIAG";const [a1,a2]=S.split(",")[s%3].split("+");const method=u()<.5?"ML":"REML";console.log(JSON.stringify({y,V,x,st,lv,a1,a2,method}));
const o={random:["~ x | reg","~ lv | st"],struct:[a1,a2],data:{x,reg:st.map(i=>"r"+i%2),st:st.map(i=>"s"+i),lv:lv.map(l=>"L"+l)},method};const L=f=>f["fit.stats"][method].ll;
const f=N.rmaMv(y,V,o);console.log("ll",L(f),"cut",L(f)-1.920729410347062,f.tau2,f.rho,f.gamma2,f.phi);
for(const t of[.004,.01,.01984,.05]){const g=N.rmaMv(y,V,{...o,tau2:t});let a=performance.now();const p=N.profileRmaMv(f,{tau2:1,xlim:[t,t+1e-7],steps:2}).ll[0];console.log(t,"plain",L(g),g.rho,g.gamma2,g.phi,"profile",p,(performance.now()-a)|0,"ms","all fixed",L(N.rmaMv(y,V,{...o,tau2:t,rho:g.rho[0],gamma2:g.gamma2,phi:g.phi})));}
