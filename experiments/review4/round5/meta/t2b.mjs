// GEN with columns, some never together; and two terms
import {N,M,O,rng,best,q} from "./h.mjs";
let t={N:0,M:0,O:0};const t0=Date.now();let c=0;
for(let s=+process.argv[2];s<+process.argv[3]&&Date.now()-t0<54000;s++){if(s%4<2)continue;const u=rng(s);const J=3+(u()<.3),n=7+Math.floor(u()*8);const mode=["dummy","mixed","full","two"][s%4];
 const y=[],V=[],Z=[],st=[],id=[];const L=Array.from({length:J},(_,i)=>Array.from({length:i+1},()=>u.n()*.5));
 for(let i=0;i<n;i++){const z=Array.from({length:J},()=>u.n());const m=1+Math.floor(u()*3);const c0=i%J,c1=(i+1)%J;const allowed=mode==="full"||mode==="two"?null:(J===3?[[0,1],[1,2]]:[[0,1],[1,2],[2,3],[0,3]])[i%(J===3?2:4)];
  for(let e=0;e<m;e++){const row=Array.from({length:J},(_,a)=>allowed&&!allowed.includes(a)?0:mode==="dummy"?+(allowed[e%2]===a):+(u.n()).toFixed(2));
   const v=.02+.1*u();y.push(+(row.reduce((a,b,ii)=>a+b*L[ii].reduce((g,h,jj)=>g+h*z[jj],0),0)+Math.sqrt(v)*u.n()).toFixed(3));V.push(+v.toFixed(3));Z.push(row);st.push(i);id.push(y.length-1);}}
 const method=u()<.5?"REML":"ML";const data={st:st.map(i=>"s"+i),id:id.map(i=>"e"+i)};for(let a=0;a<J;a++)data["x"+a]=Z.map(r=>r[a]);
 const f="~ 0 + "+Array.from({length:J},(_,a)=>"x"+a).join(" + ")+" | st";
 const o={random:mode==="two"?[f,"~ 1 | id"]:f,struct:"GEN",data,method};
 const r={};for(const[k,l]of Object.entries({N,M,O})){const a=performance.now();r[k]=q(()=>l.rmaMv(y,V,o));t[k]+=performance.now()-a;}
 const terms=[{struct:"GEN",J,Z,outer:st}];if(mode==="two")terms.push({struct:"S",outer:id});
 const b=best({y,V,X:y.map(()=>[1])},terms,method,rng(s+999),12);
 const ll=f=>f.err??f["fit.stats"][method].ll;const d=x=>typeof ll(x)==="string"?ll(x):+(ll(x)-b.f).toFixed(5);c++;
 const bad=!(Math.abs(d(r.N))<1e-4);
 // PSD of reported
 let ps="";if(!r.N.err){const R=[];const rr=r.N.rho;let z=0;for(let i=0;i<J;i++)R.push(Array(J).fill(1));for(let i=0;i<J;i++)for(let j=i+1;j<J;j++)R[i][j]=R[j][i]=rr[z++];
  const L=R.map(r=>r.slice());for(let i=0;i<J;i++){for(let j=0;j<=i;j++){let w=R[i][j]+(i===j?1e-6:0);for(let a=0;a<j;a++)w-=L[i][a]*L[j][a];if(i===j){if(w<0)ps="NOTPSD";L[i][i]=Math.sqrt(Math.max(w,1e-12));}else L[i][j]=w/L[j][j];}}}
 if(bad||ps)console.log(s,mode,J,method,"new",d(r.N),"mid",d(r.M),"old",d(r.O),ps,JSON.stringify([r.N.rho,r.N.tau2]));}
console.log(c,"time",t);
