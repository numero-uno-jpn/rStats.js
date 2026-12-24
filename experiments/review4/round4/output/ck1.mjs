import {N,M,O,rng,nrm,T} from './c.mjs';
const r=rng(+process.argv[2]||1);const t0=Date.now();const cnt={},ex={};
const add=(k,v)=>{cnt[k]=(cnt[k]||0)+1;(ex[k]??=[]).length<2&&ex[k].push(JSON.stringify(v))};
const S=a=>JSON.stringify(a);
while(Date.now()-t0<45000){cnt.n=(cnt.n||0)+1;
 const kind=Math.floor(r()*4);// ints, tenths, hundredths, continuous
 const big=r()<.2;const n=big?20+Math.floor(r()*150):2+Math.floor(r()*8);const ng=1+Math.floor(r()*4);const off=[0,0,0,2000,45000][Math.floor(r()*5)];
 const X=[];for(let i=0;i<n;i++){const g=Math.floor(r()*ng);X.push(off+Math.round(g*[5,20][n%2]+[1,4][n%3?1:0]*nrm(r)))}
 const cont=X.map(v=>v+nrm(r));
 const f=[1,10,100][kind]??1;const x=kind==3?cont:X.map(v=>v/f);
 const ww=r();const y=ww<.5?undefined:ww<.7?x.map(()=>1+Math.floor(r()*4)):ww<.85?x.map(()=>Math.floor(r()*3)):x.map(()=>Math.round(r()*100)/100+.01);
 if(y&&!y.some(v=>v>0))continue;
 const nd=new Set(x).size;const est=r()<.6?"BIC":"BIC 3.4.12",method=["linear","loglinear","quadratic"][Math.floor(r()*3)];
 const o={estimateK:est,method,...(y?{y}:{})};
 const k=1+Math.floor(r()*Math.min(5,nd));
 const run=(L,x,k)=>T(()=>L.ckmeans(x,k,o));
 const a=run(N,x,k),b=run(O,x,k);const rk=[1+Math.floor(r()*2),4+Math.floor(r()*5)];
 const a2=run(N,x,rk),b2=run(O,x,rk);
 const tag=(y?ww<.7?"w":ww<.85?"w0":"wdec":"");
 const D={x,y,k,rk,est};
 if(!!a.err!=!!b.err||!!a2.err!=!!b2.err){add("err"+tag,[a.err,b.err,a2.err,b2.err,D]);continue}
 if(kind==3){if(S(a.cluster)!=S(b.cluster)||Math.abs(a.totWithinss-b.totWithinss)>1e-9*a.totss)add("cont-fixed"+tag,[a,b,D]);if(S(a2.cluster)!=S(b2.cluster))add("cont-range"+tag,[a2.bic,b2.bic,D])}
 if(a.totWithinss>b.totWithinss*(1+1e-10)+1e-12*a.totss)add("worse than old"+tag,[a.totWithinss,b.totWithinss,D]);
 // units
 for(const u of [1000,1/3,1e-6,1e6]){const c=run(N,x.map(v=>v*u),k),c2=run(N,x.map(v=>v*u),rk);if(S(c.cluster)!=S(a.cluster))add("unit "+(off?"off ":"")+tag+(kind==3?"cont":"")+(u<1&&u>.1?"third":""),[u,c.cluster,a.cluster,D]);if(S(c2.cluster)!=S(a2.cluster))add("unit range "+(off?"off ":"")+tag+(u<1&&u>.1?"third":""),[u,c2.cluster,a2.cluster,D])}
 // mirrored cost
 // range: best bic is max, and cluster equals fixed k
 {const B=a2.bic;const m=Math.max(...B.map(v=>v.bic));const kk=a2.centers.length;const bb=B.find(v=>v.k==kk);if(B.length&&m>-Infinity&&(!bb||bb.bic<m-1e-9*Math.abs(m)-1e-9))add("bicmax"+tag,[a2.bic,kk,D]);
  if(b2.bic.length==B.length)B.forEach((v,i)=>{if(Math.abs(v.bic-b2.bic[i].bic)>1e-7*Math.max(1,Math.abs(v.bic)))add("bic vs old"+tag+est+kind,[a2.bic,b2.bic,D])});
  if(a2.centers.length!=b2.centers.length)add("k vs old"+tag+est+kind,[a2.bic,b2.bic,D]);
  const fx=run(N,x,kk);if(S(fx.cluster)!=S(a2.cluster)&&tag!="w0")add("fixed!=range"+tag,[fx.cluster,a2.cluster,D])}
 if(!big){ // brute
  const w=y??x.map(()=>1);const id=x.map((_,i)=>i).filter(i=>tag=="w0"?w[i]>0:true).sort((i,j)=>x[i]-x[j]);const z=id.map(i=>X[i]&&kind!=3?X[i]:x[i]*f),W=id.map(i=>w[i]);
  const c0=(i,j)=>{let s=0,m=0;for(let q=i;q<j;q++){s+=W[q];m+=W[q]*(z[q]-z[i])}m/=s;let t=0;for(let q=i;q<j;q++)t+=W[q]*(z[q]-z[i]-m)**2;return t};
  if(new Set(z).size>=k){let best=Infinity,bs=null;const rec=(i,kk,cost,st)=>{if(kk==0){if(i==z.length){if(cost<best-1e-9||(cost<best+1e-9&&better(st,bs))){best=Math.min(best,cost);bs=st}}return}for(let j=i+1;j<=z.length-kk+1;j++)rec(j,kk-1,cost+c0(i,j),[...st,j])};
  const better=(s,t)=>{if(!t)return true;for(let q=s.length-2;q>=0;q--)if(s[q]!=t[q])return s[q]>t[q];return false};
  rec(0,k,0,[]);const got=a.totWithinss*f*f;if(Math.abs(got-best)>1e-6*Math.max(1e-3,best))add("not optimal"+tag,[got,best,bs,a.cluster,D]);
  else {const st=[];let p=0;for(const e of bs){for(;p<e;p++)st.push(st.lengthC=0)}const lab=[];p=0;bs.forEach((e,c)=>{for(;p<e;p++)lab.push(c+1)});if(S(id.map(i=>a.cluster[i]))!=S(lab)&&kind!=3)add("tie rule"+tag,[lab,id.map(i=>a.cluster[i]),D])}}}
}
console.log(cnt);for(const k in ex)console.log(k,ex[k].map(v=>v.slice(0,900)).join("\n   "));
