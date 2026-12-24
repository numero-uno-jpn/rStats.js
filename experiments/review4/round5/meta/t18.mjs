import {N,M,O,rng,q} from "./h.mjs";let c=0,lm=0,bad=0;const t0=Date.now();
for(let s=+process.argv[2];s<+process.argv[3]&&Date.now()-t0<53000;s++){const u=rng(s*31+1),gen=s%2===0,m=4+Math.floor(u()*5),J=3,y=[],V=[],st=[],Z=[],lv=[];const sd=u()<.5?.2:.8;const L=Array.from({length:J},(_,i)=>Array.from({length:i+1},()=>u.n()*sd));
 for(let i=0;i<m;i++){const z=L.map(()=>u.n());for(let e=0;e<3;e++){if(u()<.2)continue;const r=gen?[1,+u.n().toFixed(2),+u.n().toFixed(2)]:[0,1,2].map(a=>+(a===e));const v=.03+.1*u();Z.push(r);lv.push(e);st.push(i);y.push(+(r.reduce((a,b,ii)=>a+b*L[ii].reduce((g,h,jj)=>g+h*z[jj],0),0)+Math.sqrt(v)*u.n()).toFixed(3));V.push(+v.toFixed(3));}}
 if(new Set(lv).size<3)continue;const method=u()<.5?"ML":"REML",data={a:Z.map(r=>r[1]),b:Z.map(r=>r[2]),st:st.map(i=>"s"+i),lv:lv.map(l=>"L"+l)};
 const o=gen?{random:"~ a + b | st",struct:"GEN",data,method}:{random:"~ lv | st",struct:"UN",data,method};const f=q(()=>N.rmaMv(y,V,o));if(f.err){console.log(s,f.err);continue;}const LL=g=>g.err?NaN:g["fit.stats"][method].ll,ll=LL(f);
 const w=u()<.5?"tau2":"rho",ix=Math.floor(u()*3);if(f.fixed[w][ix])continue;c++;const at=x=>LL(q(()=>N.rmaMv(y,V,{...o,[w]:f[w].map((_,i)=>i===ix?x:null)})));
 const p=N.profileRmaMv(f,{[w]:ix+1,steps:21,...(w==="rho"?{xlim:[-1,1]}:{})});let worst=0,wx=0,neg=0;p.x.forEach((x,i)=>{const d=at(x)-p.ll[i];if(Number.isNaN(p.ll[i])!==Number.isNaN(at(x)))console.log(s,"NaN",x,p.ll[i],at(x));if(d>worst){worst=d;wx=x;}if(d<neg)neg=d;});
 if(worst>1e-5)console.log(s,gen?"GEN":"UN",y.length,method,w,ix+1,"profile below plain fit by",worst.toFixed(5),"at",wx);if(neg<-1e-5)console.log(s,"plain fit below profile",neg);
 const r=N.confintRmaMv(f,{[w]:ix+1}).random[0];for(const e of["ci.lb","ci.ub"]){if(!isFinite(r[e])||r[e]===0||Math.abs(r[e])===1&&w==="rho")continue;lm++;const d=at(r[e])-ll+1.920729410347062;if(Math.abs(d)>1e-4){bad++;console.log(s,gen?"GEN":"UN",y.length,method,w,ix+1,f[w][ix],e,r[e],"off cut",d);}}}
console.log(c,lm,bad);
