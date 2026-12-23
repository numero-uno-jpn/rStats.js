import {N,O,rng,T,show,rel} from "./u.mjs";
const u=rng(21);
// exact DP by direct sums with local centring
const best=(x,w,k)=>{const s=x.map((v,i)=>[v,w[i]]).sort((a,b)=>a[0]-b[0]);const n=s.length;const c=(j,i)=>{let W=0,m=0;const z=s[j][0];for(let t=j;t<=i;t++){W+=s[t][1];m+=s[t][1]*(s[t][0]-z)}if(!W)return 0;m/=W;let q=0;for(let t=j;t<=i;t++)q+=s[t][1]*(s[t][0]-z-m)**2;return q};
 let D=Array.from({length:n},(_,i)=>c(0,i));for(let q=1;q<k;q++){const E=[];for(let i=0;i<n;i++){let b=Infinity;for(let j=q;j<=i;j++)b=Math.min(b,D[j-1]+c(j,i));E.push(b)}D=E}return D[n-1]};
const st={};const ex={};
const gen={normal:()=>u.n(),lo1:i=>i<1?-1e9:+(100*u()).toFixed(1),lo2:i=>i<2?-1e9-i*3:+(100*u()).toFixed(1),hi1:i=>i<1?1e9:+(100*u()).toFixed(1),both:i=>i<1?-1e9:i<2?1e9:+(100*u()).toFixed(1),lo30:i=>i<5?-1e8+i:+(100*u()).toFixed(1),yr:()=>45000+u.i(100)/10,mid:i=>i%3==0?1e8+u():i%3==1?u():-1e8+u()};
for(const [g,f] of Object.entries(gen))for(let it=0;it<150;it++){const n=8+u.i(12),x=Array.from({length:n},(_,i)=>f(i)),w=Array.from({length:n},()=>it%2?1:u.i(4));if(!w.some(v=>v>0))continue;const k=2+u.i(3);
 for(const [L,nm] of [[N,"new"],[O,"old"]]){const r=T(()=>L.ckmeans(x,k,{y:w}));if(typeof r=="string"){st[g+nm+r]=(st[g+nm+r]??0)+1;continue}
 const got=(()=>{let q=0;const K=Math.max(...r.cluster);for(let c=1;c<=K;c++){const id=x.map((_,i)=>i).filter(i=>r.cluster[i]==c);let W=0,m=0;const z=x[id[0]];for(const i of id){W+=w[i];m+=w[i]*(x[i]-z)}if(!W)continue;m/=W;for(const i of id)q+=w[i]*(x[i]-z-m)**2}return q})();
 const b=best(x,w,k);if(got>b*(1+1e-6)+1e-12){const kk=g+" "+nm+" subopt";st[kk]=(st[kk]??0)+1;ex[kk]??=[x,w,k,r.cluster,got,b]}
 }}
show(st);for(const k in ex)if(/new/.test(k))show(k,...ex[k]);
// zero weights vs removed, k chosen
let bad=0,tot=0;for(let it=0;it<400;it++){const n=12+u.i(15);const x=Array.from({length:n},()=>+(u.i(3)*4+u.n()).toFixed(it%2)),w=x.map(()=>u.i(3)*(it%3?1:.5));const keep=w.map((v,i)=>i).filter(i=>w[i]>0);if(keep.length<4)continue;for(const estimateK of ["BIC","BIC 3.4.12"]){tot++;const a=T(()=>N.ckmeans(x,[1,5],{y:w,estimateK})),b=T(()=>N.ckmeans(keep.map(i=>x[i]),[1,5],{y:keep.map(i=>w[i]),estimateK}));
 if(typeof a=="string"||typeof b=="string"){if(a!==b){bad++;if(bad<4)show(a,b)}continue}
 if(a.centers.length!==b.centers.length||a.centers.some((c,i)=>rel(c,b.centers[i])>1e-8)){bad++;if(bad<4)show("zero-w",x,w,estimateK,a.centers,b.centers,a.bic,b.bic)}}}show({bad,tot});
// classIntervals fisher/jenks opt + invariance
let bi=0;for(let it=0;it<200;it++){const n=10+u.i(20),x=Array.from({length:n},(_,i)=>i==0&&it%2?-1e9:+(100*u()).toFixed(1));for(const style of ["fisher","jenks","quantile","equal","sd","maximum","headtails","box","hclust","pretty"]){const a=T(()=>N.classIntervals(x,4,{style}).brks),b=T(()=>O.classIntervals(x,4,{style}).brks);if(JSON.stringify(a)!==JSON.stringify(b)&&!(it%2&&/fisher|jenks/.test(style))){bi++;if(bi<4)show(style,x,a,b)}}}show({bi});
show(T(()=>N.classIntervals([1,2,3,4,5,5,4,3,2,1],undefined,{style:"fixed",fixedBreaks:[0,2.5,5]})),T(()=>N.classIntervals([1,2,"",4,5,Infinity,4,3,2,null],3,{style:"equal"})),T(()=>N.classIntervals([1,2,2,2,2,2,2,3,9],3,{style:"dpih"})),T(()=>N.classIntervals([1,2,2,2,2,2,2,3,9],3,{style:"dpih",scalest:"stdev"}).brks));
