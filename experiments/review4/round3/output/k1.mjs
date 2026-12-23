import {L,N,O,M,js,t,u,z,short,seed} from "./common.mjs";
seed(+(process.argv[2]??6));
// ckmeans: weight 0 rows vs removed; row order; units; brute-force
const T0=Date.now();let i=0;const bad={};
const near=(a,b)=>Math.abs(a-b)<=1e-9*(1e-9+Math.abs(b));
const note=(k,...m)=>{bad[k]=(bad[k]??0)+1;if(bad[k]<=2)console.log(k,...m)};
const wss=(x,w,cl)=>{const g={};x.forEach((v,j)=>{(g[cl[j]]??=[]).push([v,w[j]])});let s=0;for(const a of Object.values(g)){const W=a.reduce((p,q)=>p+q[1],0);if(W===0)continue;const m=a.reduce((p,q)=>p+q[0]*q[1],0)/W;s+=a.reduce((p,q)=>p+q[1]*(q[0]-m)**2,0)}return s};
const brute=(x,w,k)=>{const o=x.map((v,j)=>[v,w[j]]).filter(a=>a[1]>0).sort((a,b)=>a[0]-b[0]);const n=o.length;const c=(a,b)=>{let W=0,S=0;for(let j=a;j<b;j++){W+=o[j][1];S+=o[j][0]*o[j][1]}const m=S/W;let s=0;for(let j=a;j<b;j++)s+=o[j][1]*(o[j][0]-m)**2;return s};let D=[0,...Array(n).fill(Infinity)];for(let q=0;q<k;q++){const E=Array(n+1).fill(Infinity);for(let b=1;b<=n;b++)for(let a=0;a<b;a++)if(D[a]<Infinity)E[b]=Math.min(E[b],D[a]+c(a,b));D=E}return D[n]};
while(Date.now()-T0<30000){i++;const n=4+Math.floor(u()*9),rg=3+Math.floor(u()*8),dec=[1,.1,1e-6][Math.floor(u()*3)],org=[0,0,2000,45000][Math.floor(u()*4)];
 const x=Array.from({length:n},()=>org+Math.floor(u()*rg)*dec),w=x.map(()=>u()<.3?0:[1,2,.5][Math.floor(u()*3)]);if(u()<.2){x.push(1e6);w.push(0)}
 const dist=new Set(x.filter((_,j)=>w[j]>0)).size;if(dist<2)continue;const range=u()<.4;const k=range?[1,dist]:1+Math.floor(u()*dist);
 const f=(m,x,w,k)=>t(()=>m.ckmeans(x,k,{y:w}));const a=f(N,x,w,k);
 if(typeof a==="string"){note("ERR "+a.slice(0,50),js({x,w,k}),"old",typeof f(O,x,w,k)==="string"?"err":"ok");continue}
 const kk=a.centers.length;const s=wss(x,w,a.cluster),b=brute(x,w,kk);const sc=dec*dec;const slack=org?1e-6*sc+1e-22*org*org:1e-9*sc;
 if(Math.abs(s-b)>slack+1e-9*b)note("not optimal",js({x,w,k}),s,b,js(a.cluster));
 if(Math.abs(a.totWithinss-b)>slack+1e-9*b)note("totWithinss",js({x,w,k}),a.totWithinss,b);
 // removed rows
 const keep=x.map((_,j)=>j).filter(j=>w[j]>0);const r=f(N,keep.map(j=>x[j]),keep.map(j=>w[j]),range?k:kk);
 if(typeof r!=="string"){if(r.centers.length!==kk)note("k differs with weight-0 rows removed"+(range?" (range)":""),js({x,w,k,dist}),js(a.BIC),js(r.BIC));else if(Math.abs(r.totss-a.totss)>slack)note("totss",js({x,w}),a.totss,r.totss)}
 // equals in same cluster
 const mp={};x.forEach((v,j)=>{(mp[v]??=new Set()).add(a.cluster[j])});if(Object.values(mp).some(q=>q.size>1))note("equal values in two clusters",js({x,w,k}),js(a.cluster),js(f(M,x,w,k).cluster));
 // row order
 const p=x.map((_,j)=>j).sort(()=>u()-.5);const q=f(N,p.map(j=>x[j]),p.map(j=>w[j]),k);if(typeof q==="string"||p.some((j,h)=>q.cluster[h]!==a.cluster[j]))note("order",js({x,w,k,org,dec}),js(a.cluster),js(p.map((j,h)=>[j,q.cluster?.[h]]).sort((a,b)=>a[0]-b[0]).map(v=>v[1])),a.totWithinss,q.totWithinss);
}
console.log(i,bad);
