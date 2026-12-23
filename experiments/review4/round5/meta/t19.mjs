// invariance, user-fixed subsets + limits, second term, callbacks
import {N,M,O,rng,q} from "./h.mjs";let c=0;const t0=Date.now();
for(let s=+process.argv[2];s<+process.argv[3]&&Date.now()-t0<50000;s++){const u=rng(s*37+1),J=3+(u()<.4),m=8+Math.floor(u()*5),y=[],V=[],st=[],lv=[],g=[],h=[];const L=Array.from({length:J},(_,i)=>Array.from({length:i+1},()=>u.n()*.5));
 const part=u()<.5;for(let i=0;i<m;i++){const z=L.map(()=>u.n());for(let e=0;e<J;e++){if(part?!(e===i%J||e===(i+1)%J):u()<.2)continue;const v=.03+.1*u();lv.push(e);st.push(i);g.push(i%4);h.push(Math.floor(u()*3));y.push(+(L[e].reduce((g,h,jj)=>g+h*z[jj],0)+Math.sqrt(v)*u.n()).toFixed(3));V.push(+v.toFixed(3));}}
 if(new Set(lv).size<J)continue;const method=u()<.5?"ML":"REML",data={st:st.map(i=>"s"+i),lv:lv.map(l=>"L"+l),g:g.map(i=>"g"+i),h:h.map(i=>"H"+i)};const two=u()<.4;
 const nr=J*(J-1)/2;const rho=Array.from({length:nr},(_,i)=>i%2?null:[.5,-.4,.3,0][i%4]);const o={random:two?["~ lv | st","~ h | g"]:"~ lv | st",struct:"UN",rho,data,method};if(two)o.phi=[.5,null,.2];
 const LL=g=>g.err?NaN:g["fit.stats"][method].ll;const f=q(()=>N.rmaMv(y,V,o));if(f.err){console.log(s,J,part,two,f.err);continue;}c++;const ll=LL(f);
 const k=y.length,df=method==="ML"?k:k-1;
 const chk=(n,g,e)=>{if(g.err||Math.abs(LL(g)+(e??0)-ll)>2e-6)console.log(s,J,part,two,k,n,g.err??LL(g)+(e??0)-ll);};
 for(const sc of[1e-6,1e6])chk("scale"+sc,q(()=>N.rmaMv(y.map(v=>v*sc),V.map(v=>v*sc*sc),o)),df*Math.log(sc));chk("shift",q(()=>N.rmaMv(y.map(v=>v+45000),V,o)));
 chk("miss",q(()=>N.rmaMv([...y,NaN],[...V,.1],{...o,data:Object.fromEntries(Object.entries(data).map(([k,v])=>[k,[...v,v[0]]]))})));
 const R=y.map((_,i)=>k-1-i);chk("rev",q(()=>N.rmaMv(R.map(i=>y[i]),R.map(i=>V[i]),{...o,data:Object.fromEntries(Object.entries(data).map(([k,v])=>[k,R.map(i=>v[i])]))})));
 // unfixed ll >= fixed
 const fr=q(()=>N.rmaMv(y,V,{...o,rho:undefined,phi:undefined}));{const {rho:_,phi:__,...oo}=o;const g=q(()=>N.rmaMv(y,V,oo));if(!(LL(g)>=ll-1e-6))console.log(s,"free below fixed",LL(g)-ll,g.err);}
 // limits of the free corr / tau
 const w=u()<.5?"rho":"tau2",ix=w==="rho"?1:0;if(!f.fixed[w][ix]){const p=N.profileRmaMv(f,{[w]:ix+1,xlim:[f[w][ix],f[w][ix]+.01],steps:2});if(Math.abs(p.ll[0]-ll)>1e-6)console.log(s,"prof est",w,p.ll[0]-ll);const r=q(()=>N.confintRmaMv(f,{[w]:ix+1}));if(r.err){console.log(s,"ci",r.err);continue;}
  for(const e of["ci.lb","ci.ub"]){const x=r.random[0][e];if(!isFinite(x)||x===0)continue;const v=w==="rho"?rho.map((a,i)=>i===ix?x:a):f.tau2.map((_,i)=>i?null:x);const g=q(()=>N.rmaMv(y,V,{...o,[w]:v}));const d=LL(g)-ll+1.920729410347062;if(!(Math.abs(d)<1e-4)&&!(w==="rho"&&d>0))console.log(s,J,part,two,w,f[w][ix],e,x,"off",d,g.err);}}}
console.log(c);
{const u=rng(1),yi=Array.from({length:8},()=>+u.n().toFixed(2)),vi=yi.map((_,i)=>.1+.01*i);const f=N.rma(yi,vi);const m=N.metagen(yi,vi.map(Math.sqrt));
 console.log(q(()=>N.ranktest(f).pval),q(()=>{let r;new Set([f]).forEach((...a)=>r=N.ranktest(...a));return r.pval;}),q(()=>{let r;new Set([m]).forEach((...a)=>r=N.metacum(...a));return r.TE?.length;}),q(()=>[m].map(N.metabias).length),q(()=>N.metabias(m,{method:"Egger"}).pval),q(()=>N.trimfill(m,{},new Set()).k0));}
