import {N,M,O,rng,best,q} from "./h.mjs";
const S1=["UN","GEN","HCS","HAR","DIAG","AR","CS"],S2=["SPEXP","SPGAU","SPLIN","SPRAT","SPSPH"];
let t={N:0,M:0,O:0},n=0;const t0=Date.now();const lim=+(process.argv[4]??52000);
for(let s=+process.argv[2];s<+process.argv[3]&&Date.now()-t0<lim;s++){const u=rng(s*11+1),a1=S1[s%7],a2=S2[Math.floor(u()*5)],J=3,m=5+Math.floor(u()*4);
 const y=[],V=[],lv=[],st=[],xx=[],reg=[],Z=[];const sw=u()<.5;
 for(let i=0;i<m;i++){const z=[u.n(),u.n(),u.n()];for(let l=0;l<J;l++){if(u()<.2)continue;const v=.02+.1*u();const x=+(u()*10).toFixed(1);xx.push(x);const zz=+u.n().toFixed(2);Z.push([1,zz]);y.push(+(.4*z[l]+.4*z[0]*zz*(a1==="GEN")+.6*Math.sin(x)+Math.sqrt(v)*u.n()).toFixed(3));V.push(+v.toFixed(3));lv.push(l);st.push(i);reg.push(Math.floor(u()*2));}}
 const k=y.length;if(new Set(lv).size<3)continue;
 const locs=[...new Set(xx)],D=locs.map(a=>locs.map(b=>Math.abs(a-b)));
 const method=u()<.5?"REML":"ML";const data={lv:lv.map(l=>"L"+l),st:st.map(i=>"s"+i),x:xx,reg:reg.map(r=>"r"+r),z:Z.map(r=>r[1])};
 const f1=a1==="GEN"?"~ z | st":"~ lv | st",f2="~ x | reg";
 const o={random:sw?[f1,f2]:[f2,f1],struct:sw?[a1,a2]:[a2,a1],data,method};
 const r={};for(const[kk,l]of Object.entries({N,M,O})){const a=performance.now();r[kk]=q(()=>l.rmaMv(y,V,o));t[kk]+=performance.now()-a;}n++;
 const b=best({y,V,X:y.map(()=>[1])},[a1==="GEN"?{struct:"GEN",J:2,Z,outer:st}:{struct:a1,J,inner:lv,outer:st},{struct:a2,J:locs.length,D,inner:xx.map(x=>locs.indexOf(x)),outer:reg}],method,rng(s+9),30);
 const ll=f=>f.err??f["fit.stats"][method].ll;const d=x=>typeof ll(x)==="string"?ll(x):+(ll(x)-b.f).toFixed(5);
 if(!(d(r.N)>-1e-4)||d(r.N)<d(r.O)-1e-6||d(r.N)<d(r.M)-1e-6)console.log(s,a1,a2,k,method,sw,"new",d(r.N),"mid",d(r.M),"old",d(r.O),"range own",JSON.stringify(b.x.slice(-1).map(Math.exp)),JSON.stringify(sw?r.N.phi:r.N.rho));}
console.log(n,t);
