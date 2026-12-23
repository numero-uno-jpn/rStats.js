// Limits and profiles of models with a spatial term against an own dense likelihood (h.mjs of review 4, round 5), maximised from many
// ranges, and against rmaMv with the component fixed. node lim.mjs firstSeed lastSeed kinds seconds
import {N,M,O,rng,best,q} from "./h.mjs";
const kinds=(process.argv[4]??"SPEXP,SPGAU,SPLIN,SPRAT,SPSPH").split(","),T0=Date.now(),lim=+(process.argv[5]??55)*1000,c={fits:0,short:0,limits:0,off:0,below:0,points:0,low:0,plain:0},ms={N:0,O:0,fit:0,fitO:0};
for(let s=+process.argv[2];s<+process.argv[3]&&Date.now()-T0<lim;s++){const u=rng(s*31+7),[S1,S2]=kinds[s%kinds.length].split("+"),m=5+Math.floor(u()*5),J=3,sig=!S2&&u()<.6;
 const y=[],V=[],x=[],st=[],lv=[],Z=[];for(let i=0;i<m;i++){const b=u.n()*.5,e=[u.n(),u.n(),u.n()];for(let l=0;l<J;l++){if(u()<.2)continue;const v=.02+.1*u();lv.push(l);st.push(i);const z=+u.n().toFixed(2);Z.push([1,z]);x.push(+(u()*10).toFixed(1));y.push(+((sig?b:0)+(S2?.4*e[l]+.2*b*(1+z*(S2==="GEN")):0)+.6*Math.sin(x.at(-1))+Math.sqrt(v)*u.n()).toFixed(3));V.push(+v.toFixed(3));}}
 if(new Set(lv).size<3)continue;const reg=st.map(i=>i%2),locs=[...new Set(x)],D=locs.map(a=>locs.map(b=>Math.abs(a-b)));const method=u()<.5?"ML":"REML";
 const data={x,z:Z.map(r=>r[1]),reg:reg.map(i=>"r"+i),st:st.map(i=>"s"+i),lv:lv.map(l=>"L"+l)};
 const o={random:S2?["~ x | reg",S2==="GEN"?"~ z | st":"~ lv | st"]:sig?["~ x | reg","~ 1 | st"]:"~ x | reg",struct:S2?[S1,S2]:S1,data,method};
 const L=f=>f["fit.stats"][method].ll;let a=performance.now();const f=q(()=>N.rmaMv(y,V,o));ms.fit+=performance.now()-a;if(f.err){console.log(s,kinds[s%kinds.length],f.err);continue;}c.fits++;
 a=performance.now();const g=q(()=>O.rmaMv(y,V,o));ms.fitO+=performance.now()-a;
 const terms=fx=>[{struct:S1,J:locs.length,D,inner:x.map(z=>locs.indexOf(z)),outer:reg,fix:fx?.g===0?fx:undefined},...(S2?[{struct:S2,J:S2==="GEN"?2:J,Z,inner:lv,outer:st,fix:fx?.g===1?fx:undefined}]:sig?[{struct:"S",outer:st,fix:fx?.g===1?fx:undefined}]:[])];
 // the starts: ranges over the distances, two sets of the others
 const own=fx=>{const t=terms(fx),nr=fx?.g===0&&fx.rho!==undefined,nt=fx?.g===0&&fx.tau!==undefined?0:1,rest=S2?(S2==="GEN"||S2==="UN"?(J=>J*(J+1)/2)(S2==="GEN"?2:3):S2==="AR"||S2==="CS"?2:S2==="DIAG"?3:4)-(fx?.g===1?1:0):sig?(fx?.g===1?0:1):0;const w=[];const all=[...new Set(D.flat())].filter(d=>d>0).sort((a,b)=>a-b);
  const rs=nr?[0]:[all[0]/2,...Array.from({length:14},(_,i)=>all[Math.floor(i*(all.length-1)/13)]+1e-6),15,40,200];for(const r of rs)for(const k of [0,1]){const v=[];if(nt)v.push([.5,.2][k]*Math.max(1,r>10?Math.sqrt(r/10):1));if(!nr)v.push(Math.log(r));for(let i=0;i<rest;i++)v.push([.4,.15][k]*(S2==="UN"||S2==="GEN"?u.n():S2&&S2!=="DIAG"&&i===rest-1?1:1));w.push(v);}const b=best({y,V,X:y.map(()=>[1])},t,method,rng(s+5),3,w);own.x=b.x;return b.f;};
 const ll=L(f),b0=own();if(b0>ll+1e-4){c.short++;console.log(JSON.stringify(own.x.map(v=>+v.toFixed(4))),s,kinds[s%kinds.length],sig,y.length,method,"FIT short",(b0-ll).toFixed(5),"old",g.err??(L(g)-ll).toFixed(5),f.rho,f.phi);}
 const cut=ll-1.920729410347062,list=S2?[["tau2",0],["rho",0],["gamma2",0],...(f.phi.length?[["phi",0]]:[])]:[["tau2",0],["rho",0],...(sig?[["sigma2",0]]:[])];const [w,ix]=list[Math.floor(u()*list.length)];
 const fixed=(w,x)=>w==="tau2"?{g:0,tau:0,v:x}:w==="rho"?{g:0,rho:0,v:x}:w==="phi"?{g:1,rho:S2==="UN"||S2==="GEN"?[0,1]:0,v:x}:{g:1,tau:0,v:x};
 const plain=x=>L(N.rmaMv(y,V,{...o,[w]:w==="rho"||f[w].length===1?x:f[w].map((_,i)=>i===ix?x:null)}));
 a=performance.now();const r=N.confintRmaMv(f,{[w]:ix+1}).random[0];ms.N+=performance.now()-a;let ro={};if(!g.err){a=performance.now();ro=q(()=>O.confintRmaMv(g,{[w]:ix+1}).random?.[0]);ms.O+=performance.now()-a;}
 const say=(...z)=>console.log(s,kinds[s%kinds.length],sig,y.length,method,w,"est",f[w][ix].toFixed(4),...z);
 for(const e of["ci.lb","ci.ub"]){c.limits++;const v=r[e],inf=!isFinite(v),at=inf?1e5:v,edge=inf||v===0||(w==="phi"&&(Math.abs(v)>1-1e-9||(["CS","HCS"].includes(S2)&&v<-.5+1e-9)));
  const p=q(()=>plain(at)),P=own(fixed(w,at===0&&w==="rho"?1e-4:at));const d=Math.max(P,p.err?-Infinity:p)-cut;if(edge?d<-1e-3:Math.abs(d)>2e-4){c.off++;say(e,v,"own",(P-cut).toFixed(5),"plain",p.err??(p-cut).toFixed(5),"old",ro?.[e]);}
  if(!inf&&!p.err&&Math.abs(p-cut)>1e-4&&!edge)c.plain++;}
 const pr=N.profileRmaMv(f,{[w]:ix+1,steps:6});pr.x.forEach((x,i)=>{c.points++;const P=own(fixed(w,Math.max(x,w==="rho"?1e-4:-1)));if(!(w==="phi"&&["CS","HCS"].includes(S2)&&x<-.5)&&!(pr.ll[i]>P-2e-4)){c.low++;say("profile",x.toFixed(4),"short",(P-pr.ll[i]).toFixed(5));}});}
console.log(JSON.stringify(c),JSON.stringify(Object.fromEntries(Object.entries(ms).map(([k,v])=>[k,v/c.fits|0]))));
