// natural: intercept + 2 moderators slopes, mods in the model, k ~ 30-60; and UN 3 with sigma
import {N,M,O,rng,best,q} from "./h.mjs";let c=0;const t0=Date.now();
for(let s=+process.argv[2];s<+process.argv[3]&&Date.now()-t0<52000;s++){const u=rng(s*29+1),gen=s%2===0,m=8+Math.floor(u()*7),J=3,y=[],V=[],st=[],Z=[],lv=[],id=[];const L=Array.from({length:J},(_,i)=>Array.from({length:i+1},()=>u.n()*.4));
 for(let i=0;i<m;i++){const z=L.map(()=>u.n());for(let e=0;e<3;e++){if(u()<.15)continue;const r=gen?[1,+u.n().toFixed(2),+u.n().toFixed(2)]:[0,1,2].map(a=>+(a===e));const v=.03+.1*u();Z.push(r);lv.push(e);id.push(y.length);st.push(i);y.push(+(r.reduce((a,b,ii)=>a+b*L[ii].reduce((g,h,jj)=>g+h*z[jj],0),0)+Math.sqrt(v)*u.n()).toFixed(3));V.push(+v.toFixed(3));}}
 const method=u()<.5?"ML":"REML",data={a:Z.map(r=>r[1]),b:Z.map(r=>r[2]),st:st.map(i=>"s"+i),lv:lv.map(l=>"L"+l),id:id.map(i=>"e"+i)};
 const o=gen?{random:"~ a + b | st",struct:"GEN",mods:"~ a + b",data,method}:{random:["~ lv | st","~ 1 | id"],struct:"UN",mods:"~ lv",data,method};
 const r={};for(const[k,l]of Object.entries({N,M,O}))r[k]=q(()=>l.rmaMv(y,V,o));c++;
 const b=best({y,V,X:Z.map(r=>[1,r[1],r[2]])},gen?[{struct:"GEN",J,Z,outer:st}]:[{struct:"UN",J,inner:lv,outer:st},{struct:"S",outer:id}],method,rng(s),15);
 const d=f=>f.err??(f["fit.stats"][method].ll-b.f).toFixed(5);if(!(+d(r.N)>-1e-4))console.log(s,gen?"GEN":"UN+S",y.length,method,"new",d(r.N),"mid",d(r.M),"old",d(r.O));}
console.log(c);
