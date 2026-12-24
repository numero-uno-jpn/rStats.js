// UN patterns with never co-occurring pairs vs my own many-start max
import {N,M,O,rng,best,q} from "./h.mjs";
const pats={chain3:[[0,1],[1,2]],sep:[[0,1],[2,3]],ring4:[[0,1],[1,2],[2,3],[0,3]],chain4:[[0,1],[1,2],[2,3]],star4:[[0,1],[0,2],[0,3]],tri1:[[0,1,2],[2,3]],ring5:[[0,1],[1,2],[2,3],[3,4],[0,4]],one:[[0,1],[1,2],[0],[2]],bip:[[0,1],[0,2],[3,1],[3,2],[4,0],[4,3]]};
let t={N:0,M:0,O:0};const names=Object.keys(pats),t0=Date.now();
for(let s=+process.argv[2];s<+process.argv[3]&&Date.now()-t0<54000;s++){const u=rng(s);const nm=names[s%names.length],P=pats[nm],J=Math.max(...P.flat())+1;
 const n=6+Math.floor(u()*8),y=[],V=[],lv=[],st=[];const L=Array.from({length:J},(_,i)=>Array.from({length:i+1},()=>u.n()*.5));
 for(let i=0;i<n;i++){const z=Array.from({length:J},()=>u.n());for(const l of P[i%P.length]){const v=.02+.1*u();y.push(+(.3*l+L[l].reduce((a,b,c)=>a+b*z[c],0)+Math.sqrt(v)*u.n()).toFixed(3));V.push(+v.toFixed(3));lv.push(l);st.push(i);}}
 const method=u()<.5?"REML":"ML",modl=u()<.5;const data={y,lv:lv.map(l=>"L"+l),st:st.map(i=>"s"+i)};
 const o={random:"~ lv | st",struct:"UN",data,method,...(modl?{mods:"~ lv"}:{})};
 const r={};for(const[k,l]of Object.entries({N,M,O})){const a=performance.now();r[k]=q(()=>l.rmaMv(y,V,o));t[k]+=performance.now()-a;}
 const X=y.map((_,i)=>modl?[1,...Array.from({length:J-1},(_,j)=>+(lv[i]===j+1))]:[1]);
 const b=best({y,V,X},[{struct:"UN",J,inner:lv,outer:st}],method,rng(s+999),12);
 const ll=f=>f.err??f["fit.stats"][method].ll;const d=x=>typeof ll(x)==="string"?ll(x):+(ll(x)-b.f).toFixed(5);
 const p=r.N.err?0:r.N.p+r.N.fixed.tau2.filter(x=>!x).length+r.N.fixed.rho.filter(x=>!x).length;
 const aic=r.N.err?NaN:-2*ll(r.N)+2*p-r.N["fit.stats"][method].AIC;
 const bad=!(Math.abs(d(r.N))<1e-4)||Math.abs(aic)>1e-8;
 if(bad||process.argv[4])console.log(s,nm,method,modl,"new",d(r.N),"mid",d(r.M),"old",d(r.O),"aic",aic,bad?"***":"",bad?JSON.stringify([r.N.rho,r.N.tau2]):"");
 if(!r.N.err&&(r.N.fixed.rho.some((x,i)=>x&&r.N.rho[i]!==0)||!r.N.warnings.some(w=>/never occurred/.test(w))))console.log(s,"warn/fixed?",r.N.fixed.rho,r.N.rho,r.N.warnings);
}
console.log("time",t);
