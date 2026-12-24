import {N,M,O,rng,q} from "./h.mjs";
const S=["CS","HCS","UN","HAR","AR","DIAG","CAR","GEN","GEN3","CSCS","UNsig","SPEXP"];const t={N:{},O:{}};let c=0,same=0;const t0=Date.now();
for(let s=+process.argv[2];s<+process.argv[3]&&Date.now()-t0<54000;s++){const u=rng(s*13+5),k0=S[s%S.length],J=2+Math.floor(u()*3),m=8+Math.floor(u()*12);
 const y=[],V=[],lv=[],st=[],x=[],z=[],id=[],g2=[];for(let i=0;i<m;i++){const b=u.n()*.4;for(let l=0;l<J;l++){if(u()<.25)continue;const v=.02+.1*u();lv.push(l+1);st.push(i);x.push(+(u()*10).toFixed(1));z.push(+u.n().toFixed(2));y.push(+(b+.2*l+.3*u.n()+Math.sqrt(v)*u.n()+.2*z.at(-1)).toFixed(3));V.push(+v.toFixed(3));id.push(y.length);g2.push(i%4);}}
 const data={lv:k0==="CAR"?lv:lv.map(l=>"L"+l),st:st.map(i=>"s"+i),x,z,id:id.map(i=>"e"+i),g2:g2.map(i=>"g"+i)};
 const o={GEN:{random:"~ z | st",struct:"GEN"},GEN3:{random:"~ z + x | st",struct:"GEN"},CSCS:{random:["~ lv | st","~ lv | g2"],struct:["CS","UN"]},UNsig:{random:["~ lv | st","~ 1 | id"],struct:"UN"},SPEXP:{random:"~ x | g2",struct:"SPEXP"}}[k0]??{random:"~ lv | st",struct:k0};
 Object.assign(o,{data,method:u()<.5?"ML":"REML",...(u()<.5?{mods:"~ z"}:{})});
 const run=(l,y1=y,V1=V,o1=o)=>q(()=>l.rmaMv(y1,V1,o1));const ll=f=>f["fit.stats"][o.method].ll;
 let a=performance.now();const n=run(N);const tn=performance.now()-a;a=performance.now();const ol=run(O);const to=performance.now()-a;(t.N[k0]??=[]).push(tn);(t.O[k0]??=[]).push(to);c++;
 if(n.err||ol.err){if(n.err!==ol.err)console.log(s,k0,"N",n.err,"O",ol.err);continue;}
 const vec=f=>[...f.beta,...f.se,...f.sigma2,...f.tau2,...f.gamma2,f.QE,f["fit.stats"][o.method].AIC];const dd=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(v-b[i])));
 const D=dd(vec(n),vec(ol)),dl=ll(n)-ll(ol);if(D<1e-5)same++;else if(dl<1e-6)console.log(s,k0,J,y.length,"DIFF",D.toExponential(2),"dll",dl.toExponential(2),JSON.stringify([n.tau2,ol.tau2,n.rho,ol.rho]));
 // invariance
 const P=y.map((_,i)=>i).sort((a,b)=>Math.sin(a*7.3+s)-Math.sin(b*7.3+s));const pd=Object.fromEntries(Object.entries(data).map(([k,v])=>[k,P.map(i=>v[i])]));
 for(const[nm,f]of [["perm",run(N,P.map(i=>y[i]),P.map(i=>V[i]),{...o,data:pd})],["x1000",run(N,y.map(v=>v*1000),V.map(v=>v*1e6))],["+2000",run(N,y.map(v=>v+2000))]]){
  const lk=nm==="x1000"?ll(f)+(y.length-(o.method==="REML"?n.p:0))*Math.log(1000):ll(f);if(f.err||Math.abs(lk-ll(n))>1e-5)console.log(s,k0,J,y.length,nm,f.err??lk-ll(n));}}
const md=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,+(v.reduce((a,b)=>a+b,0)/v.length).toFixed(0)]));console.log(c,"same",same,md(t.N),md(t.O));
