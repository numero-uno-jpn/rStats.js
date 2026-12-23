// profiles & limits; UN/GEN with 3-4 levels, all pairs or partial, optional second term
import {N,M,O,rng,best,q} from "./h.mjs";
const kinds=(process.argv[4]??"UNfull,UNpart,GENint,UNsig").split(",");const V0=+(process.argv[5]??1);
const t0=Date.now();let t={N:0,O:0,Np:0,Op:0},n=0,cmp=0;
for(let s=+process.argv[2];s<+process.argv[3]&&Date.now()-t0<52000;s++){const u=rng(s*7+3),kind=kinds[s%kinds.length],J=u()<.2?4:3,m=6+Math.floor(u()*9);
 const y=[],V=[],lv=[],st=[],id=[],Z=[];const sdv=u()<.5?.5:.15;const L=Array.from({length:J},(_,i)=>Array.from({length:i+1},()=>u.n()*sdv));
 for(let i=0;i<m;i++){const z=Array.from({length:J},()=>u.n());
  if(kind==="GENint"){const ne=1+Math.floor(u()*4);for(let e=0;e<ne;e++){const row=[1,...Array.from({length:J-1},()=>+u.n().toFixed(2))];const v=.02+.1*u();Z.push(row);y.push(+(row.reduce((a,b,ii)=>a+b*L[ii].reduce((g,h,jj)=>g+h*z[jj],0),0)+Math.sqrt(v)*u.n()).toFixed(3));V.push(+v.toFixed(3));st.push(i);id.push(y.length-1);}}
  else for(let l=0;l<J;l++){if(kind==="UNpart"?!(l===i%J||l===(i+1)%J)||(J===3&&i%J===2):u()<.25)continue;const v=.02+.1*u();y.push(+(L[l].reduce((a,b,c)=>a+b*z[c],0)+Math.sqrt(v)*u.n()).toFixed(3));V.push(+v.toFixed(3));lv.push(l);st.push(i);id.push(y.length-1);}}
 const method=u()<.5?"REML":"ML";const data={y,lv:lv.map(l=>"L"+l),st:st.map(i=>"s"+i),id:id.map(i=>"e"+i)};if(Z.length)for(let a=1;a<J;a++)data["x"+a]=Z.map(r=>r[a]);
 const base=Z.length?"~ "+Array.from({length:J-1},(_,a)=>"x"+(a+1)).join(" + ")+" | st":"~ lv | st";
 const o={random:kind==="UNsig"?[base,"~ 1 | id"]:base,struct:Z.length?"GEN":"UN",data,method};const X=y.map(()=>[1]);
 const tm=fix=>{const a=[Z.length?{struct:"GEN",J,Z,outer:st,fix}:{struct:"UN",J,inner:lv,outer:st,fix}];if(kind==="UNsig")a.push({struct:"S",outer:id});return a;};
 const f=q(()=>N.rmaMv(y,V,o));if(f.err){console.log(s,kind,f.err);continue;}n++;
 const b0=best({y,V,X},tm(),method,rng(s),10);const ll=f["fit.stats"][method].ll;if(b0.f>ll+1e-4)console.log(s,kind,J,y.length,"FIT short",(b0.f-ll).toFixed(4));
 const pr=[];for(let i=0;i<J;i++)for(let j=i+1;j<J;j++)pr.push([i,j]);
 const c=1.920729410347062;const w=u()<.5?"tau2":"rho",ix=Math.floor(u()*f[w].length);if(f.fixed[w][ix])continue;
 let a=performance.now();const ci=q(()=>N.confintRmaMv(f,{[w]:ix+1}));t.N+=performance.now()-a;
 const P=x=>best({y,V,X},tm(w==="tau2"?{tau:ix,v:x}:{rho:pr[ix],v:x}),method,rng(s+5),8).f;
 const row=ci.random?.[0];if(!row){console.log(s,"ci?",ci.err);continue;}
 a=performance.now();const pf=N.profileRmaMv(f,{[w]:ix+1,steps:15});t.Np+=performance.now()-a;
 const of=q(()=>O.rmaMv(y,V,o));if(!of.err){a=performance.now();q(()=>O.confintRmaMv(of,{[w]:ix+1}));t.O+=performance.now()-a;a=performance.now();q(()=>O.profileRmaMv(of,{[w]:ix+1,steps:15}));t.Op+=performance.now()-a;}
 const msg=[];
 for(const[k,e]of [["lb",row["ci.lb"]],["ub",row["ci.ub"]]]){if(!isFinite(e)||(w==="tau2"&&e===0)){if(e===Infinity){const v=P(1e6*Math.max(1,f.tau2[ix]));if(v-ll+c<0)msg.push("ub Inf but own at 1e6 "+(v-ll+c).toFixed(3));}continue;}const v=P(e)-(ll-c);if(Math.abs(e)===1&&w==="rho"?v<-1e-4:Math.abs(v)>1e-4)msg.push(k+" "+e.toFixed(4)+" own-cut "+v.toFixed(4));}
 pf.x.forEach((x,i)=>{if(i%2)return;cmp++;const v=P(x);if(!(Math.abs(v-pf.ll[i])<1e-4))msg.push(`prof x=${x.toFixed(4)} lib ${pf.ll[i].toFixed(4)} own ${v.toFixed(4)}`);});
 if(msg.length)console.log(s,kind,J,y.length,method,w,ix+1,"est",f[w][ix].toFixed(4),"ll",ll.toFixed(4),msg.slice(0,5).join(" ; "));}
console.log(n,cmp,t);
