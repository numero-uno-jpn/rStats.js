// timings on common sizes: fit, confint (all), profile
import {N,M,O,rng,q} from "./h.mjs";
const t0=Date.now();
const cases=[["UN",2,20],["HCS",4,20],["UN",3,20],["UN",4,20],["UN",4,60],["UN",5,30],["GEN",2,20],["GEN",3,20],["CS",3,50],["SPEXP",3,12]].slice(+process.argv[2],+process.argv[3]);
for(const[k0,J,m]of cases){const u=rng(77),y=[],V=[],lv=[],st=[],x=[],z=[];for(let i=0;i<m;i++){const b=u.n()*.4;for(let l=0;l<J;l++){if(u()<.1)continue;const v=.02+.1*u();lv.push("L"+l);st.push("s"+i);x.push(+(u()*10).toFixed(1));z.push(+u.n().toFixed(2));y.push(b+.3*u.n()+Math.sqrt(v)*u.n());V.push(v);}}
 const o={random:k0==="GEN"?(J===2?"~ z | st":"~ z + x | st"):k0==="SPEXP"?"~ x | st":"~ lv | st",struct:k0,data:{lv,st,x,z}};const row=[k0,J,"k="+y.length];
 for(const[n,l]of Object.entries({N,M,O})){if(n==="M"&&J>3)continue;let a=performance.now();const f=q(()=>l.rmaMv(y,V,o));const t1=performance.now()-a;if(f.err){row.push(n,f.err);continue;}a=performance.now();q(()=>l.confintRmaMv(f));const t2=performance.now()-a;a=performance.now();q(()=>l.profileRmaMv(f,{tau2:1}));const t3=performance.now()-a;row.push(n,`fit ${t1|0} confint ${t2|0} prof ${t3|0} ms ll ${f["fit.stats"].REML.ll.toFixed(5)}`);}
 console.log(row.join(" | "));if(Date.now()-t0>50000)break;}
