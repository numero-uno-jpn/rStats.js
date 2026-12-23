import {N,M,O,rng,best,q} from "./h.mjs";
const S=(process.argv[4]??"CS,HCS,HAR,AR,DIAG,SPEXP,SPGAU,SPLIN,UN,UNfew").split(",");const t0=Date.now();let c=0;const T={N:0,O:0};
for(let s=+process.argv[2];s<+process.argv[3]&&Date.now()-t0<52000;s++){const u=rng(s*17+5),k0=S[s%S.length],J=k0==="UNfew"?3:2+Math.floor(u()*3),m=k0==="UNfew"?4+Math.floor(u()*4):5+Math.floor(u()*8),sp=k0.startsWith("SP"),sig=u()<.4&&k0!=="UNfew";
 const y=[],V=[],lv=[],st=[],x=[];const r0=u.n()*.6;for(let i=0;i<m;i++){const b=u.n();for(let l=0;l<J;l++){if(u()<.2)continue;const v=.02+.1*u();lv.push(l);st.push(i);x.push(+(u()*10).toFixed(1));y.push(+((sp?.6*Math.sin(x.at(-1)):b*r0*(u()<.3?-1:1)*(l%2?1:.5))+.3*u.n()*(l===1?1:.2)+Math.sqrt(v)*u.n()).toFixed(3));V.push(+v.toFixed(3));}}
 const k=y.length,JJ=Math.max(...lv)+1;if(new Set(lv).size<JJ||JJ<2)continue;const reg=st.map(i=>i%2),locs=[...new Set(x)],D=locs.map(a=>locs.map(b=>Math.abs(a-b)));
 const data={lv:lv.map(l=>"L"+l),st:st.map(i=>"s"+i),x,reg:reg.map(i=>"r"+i),g2:st.map(i=>"g"+i%3)};const method=u()<.5?"ML":"REML",str=k0==="UNfew"?"UN":k0;
 const base=sp?"~ x | reg":"~ lv | st";const o={random:sig?[base,"~ 1 | g2"]:base,struct:str,data,method};const X=y.map(()=>[1]);
 const tm=(w,ix,v)=>{const pr=[];for(let i=0;i<JJ;i++)for(let j=i+1;j<JJ;j++)pr.push([i,j]);const fix=w==="tau2"?{tau:ix,v}:w==="rho"?{rho:str==="UN"?pr[ix]:0,v}:undefined;
  const a=[sp?{struct:str,J:locs.length,D,inner:x.map(z=>locs.indexOf(z)),outer:reg,fix}:{struct:str,J:JJ,inner:lv,outer:st,fix}];if(sig)a.push({struct:"S",outer:st.map(i=>i%3),fix:w==="sigma2"?{tau:0,v}:undefined});return a;};
 const d={y,V,X};const f=q(()=>N.rmaMv(y,V,o));if(f.err){console.log(s,k0,f.err);continue;}const ll=f["fit.stats"][method].ll;const b=best(d,tm(),method,rng(s),15);if(b.f>ll+1e-4)console.log(s,k0,sig,JJ,k,"FIT short",(b.f-ll).toFixed(4));
 for(const w of ["tau2","rho",...(sig?["sigma2"]:[])]){if(!f[w].length)continue;const ix=Math.floor(u()*f[w].length);if(f.fixed[w][ix])continue;c++;
  const P=x=>best(d,tm(w,ix,x),method,rng(s+5),10).f;let a=performance.now();const ci=q(()=>N.confintRmaMv(f,{[w]:ix+1}));T.N+=performance.now()-a;const row=ci.random?.[0];if(!row){console.log(s,k0,w,ci.err);continue;}
  const of=q(()=>O.rmaMv(y,V,o));a=performance.now();const oc=of.err?{}:q(()=>O.confintRmaMv(of,{[w]:ix+1}));T.O+=performance.now()-a;
  const cut=ll-1.920729410347062,msg=[];for(const e of["ci.lb","ci.ub"]){const v0=row[e];if(!isFinite(v0)){const v=P(sp&&w==="rho"?1e5:1e5);if(v<cut-1e-3)msg.push(e+" Inf own@1e5 "+(v-cut).toFixed(3));continue;}const lo=w==="rho"&&!sp?-1:0;
    const at=P(v0)-cut;const border=(v0<=1e-12&&w!=="rho")||(w==="rho"&&(sp?v0===0:Math.abs(v0)>=1-1e-9||(["CS","HCS"].includes(str)&&v0<=-1/(JJ-1)+1e-9)));if(sp&&w==="rho"&&v0===0)continue;if(border?at<-1e-3:Math.abs(at)>2e-4)msg.push(`${e} ${v0} own-cut ${at.toFixed(4)}`);}
  const xs=N.profileRmaMv(f,{[w]:ix+1,steps:7});xs.x.forEach((x,i)=>{if(sp&&w==="rho"&&x===0)return;const v=P(x);if(Math.abs(v-xs.ll[i])>2e-4||Number.isNaN(xs.ll[i]))msg.push(`prof ${x.toFixed(4)} lib ${xs.ll[i].toFixed(4)} own ${v.toFixed(4)}`);});
  if(msg.length)console.log(s,k0,sig,JJ,k,method,w,ix+1,"est",f[w][ix].toFixed(4),"old",JSON.stringify(oc.random?.[0]),msg.slice(0,4).join(" ; "));}}
console.log(c,T);
