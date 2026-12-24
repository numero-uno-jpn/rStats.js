// sh3.mjs s0 s1 formula: limits of three-column terms at x, x+2000, x+45000 against new.mjs at x and an own profile
import {rng,data} from "../r26/mixed/gen.mjs";import {profile} from "../r26/mixed/ind.mjs";console.warn=()=>{};const N=await import("../r26/lib/new.mjs"),L=await import("./fin.mjs");
const [a,b,f]=[+process.argv[2],+process.argv[3],process.argv[4]];const t0=Date.now();let n=0,lim=0;const T={new:0,r8:0,r2000:0,r45000:0};
for(let s=a;s<b&&Date.now()-t0<80000;s++){const R=rng(s);const d=data(R,{mode:"unbal",m:5,G:R.int(6,10)});if(d.y.length>60)continue;const D=x=>({...d,x});const go=(X,x,parm,k)=>{const t=performance.now();try{const m=X.lmer(f,D(x),{REML:false});const c=X.confintLmer(m,{signames:false,parm});if(k)T[k]+=performance.now()-t;return{names:c.names,v:c.names.flatMap((_,i)=>[c.lower[i],c.upper[i]]),dev:m.deviance,m}}catch(e){return{err:e.message.slice(0,50)}}};
 const old=go(N,d.x,"theta_","new"),r=go(L,d.x,"theta_","r8");if(r.err||old.err){if(r.err!==old.err)console.log("ERR",s,old.err,r.err);continue}n++;
 const far={};for(const h of [2000,45000])far[h]=go(L,d.x.map(v=>v+h),"theta_","r"+h);
 const cut=r.dev+3.841458820694124;const X=d.x.map((x,i)=>f.includes("(f")?[1,+(d.f[i]==="b"),+(d.f[i]==="c")]:[1,x,d.z[i]]);const fx=f.includes("(f")?X:X;const terms=[{codes:d.g,M:X},...(f.includes("1|h")?[{codes:d.h,M:X.map(()=>[1])}]:[])];
 r.names.forEach((nm,i)=>[0,1].forEach(j=>{lim++;const u=r.v[2*i+j],q=old.v[2*i+j];const cols=f.includes("(f")?["(Intercept)","fb","fc"]:["(Intercept)","x","z"];
  const show=what=>{let own="";const m=nm.match(/^(sd|cor)_(.*)\|g$/);if(m&&!what.includes("INV")){const tg=m[1]==="sd"?{kind:"sd",term:0,row:cols.indexOf(m[2])}:(([p1,p2])=>({kind:"cor",term:0,i:cols.indexOf(p2),j:cols.indexOf(p1)}))(m[2].split("."));own=[q,u].map(v=>Math.abs(v)===1&&m[1]==="cor"||v===0?"b":(profile(fx,d.y,terms,undefined,tg,v,rng(4),25).f-cut).toFixed(4)).join(" ")}console.log(what,s,d.y.length,nm,j?"up":"lo",q,u,"own-level at new, r8:",own)};
  if(!(Math.abs(u-q)<=1e-4*Math.max(1,Math.abs(q)))&&!(Number.isNaN(u)&&Number.isNaN(q)))show("DIF");
  if(!nm.includes("Intercept)|g")&&!f.includes("(f"))for(const h of [2000,45000]){const w=far[h].v?.[2*i+j];if(!(Math.abs(u-w)<=1e-4*Math.max(1,Math.abs(u))))console.log("INV",h,s,nm,j?"up":"lo",u,w,far[h].err??"")}}))}
console.log(n,"sets",lim,"limits",JSON.stringify(T));
