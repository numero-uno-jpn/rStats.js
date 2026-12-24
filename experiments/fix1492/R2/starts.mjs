// which starts reach the best maximum of a cauchit model with the slope held (own likelihood, own BFGS)
const N=await import(process.env.NEW); import {setPn,nllg,minim} from "./clmlib.mjs";
N.setWarningHandler(()=>{});setPn(x=>N.pnorm(x));
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const T0=Date.now(),miss={},tot={n:0},ex={};const K=1.9207294;
for(let s=+process.argv[2];Date.now()-T0<+process.argv[3];s++){const r=rng(s*31+7),z=()=>Math.sqrt(-2*Math.log(1-r()))*Math.cos(6.283185307*r()),n=[15,25,40,80][s%4],J=r()<.5?3:4;
 const nom=s%3===1;const d={x:[],g:[],h:[],y:[]};for(let i=0;i<n;i++){const x=s%2?Math.round(3*z()):z(),g=+(r()<.5),h=+(r()<.5),l=x*(s%2?.3:.8)+.6*g+z()*1.3;d.x.push(x);d.g.push(g);d.h.push(h);d.y.push("c"+[-1,.2,1.3].slice(0,J-1).filter(t=>l>t).length)}
 let f;try{f=N.clm("y ~ x + g",d,{link:"cauchit",...(nom?{nominal:"~ h"}:{})})}catch{continue}
 if(f.convergence.code!==0)continue;const L=[...new Set(d.y)].sort(),a=nom?2:1,Jn=L.length;if(Jn<3)continue;
 const m={y:d.y.map(v=>L.indexOf(v)),J:Jn,N:d.h.map(h=>nom?[1,h]:[1]),X:d.x.map((x,i)=>[x,d.g[i]]),S:d.x.map(()=>[]),w:d.x.map(()=>1),link:"cauchit"};
 const A=Object.values(f.alpha),al=[];for(let j=0;j<Jn-1;j++)for(let k=0;k<a;k++)al.push(A[k*(Jn-1)+j]);const psi=[...al,...Object.values(f.beta)];if(psi.some(v=>!(Math.abs(v)<30)))continue;const nA=al.length,v0=nllg(m,psi);
 let se;try{const c=N.clmConfint(f);se=c}catch{continue}
 for(const k of [0,1])for(const sd of [0,1])for(const u of [.7,1.05]){let lim=se.values[k][sd];if(!Number.isFinite(lim)||(se.warnings.length))continue;const b=psi[nA+k]+(lim-psi[nA+k])*u;const q=nA+k;
  const run=(mm,st)=>{const t=st.slice();t[q]=b;const g=minim(mm,t,q);return g};
  const R={};
  // A path
  let p=psi.slice(),prev=null;for(let i=1;i<=8;i++){const at=psi[q]+(b-psi[q])*i/8;const t=p.slice();t[q]=at;const g=minim(m,t,q);if(!g)break;p=g.x;if(i===8)R.A=g}
  R.A0=run(m,psi);
  const via=(link,S)=>{const st=psi.map(()=>0);for(let j=0;j<Jn-1;j++)st[j*a]=j-1;st[q]=b/S;const lg=minim({...m,link},st,q);return lg?run(m,lg.x.map(v=>v*S)):null};
  R.C=via("logit",1);
  const gr=(mm,x)=>{const G=new Array(x.length).fill(0);nllg(mm,x,G);return G};
  const cov=(mm,x)=>{const fr=x.map((_,i)=>i).filter(i=>i!==q);const H=fr.map(i=>{const h=1e-4*Math.max(1,Math.abs(x[i])),u=x.slice(),v=x.slice();u[i]+=h;v[i]-=h;const A=gr(mm,u),B=gr(mm,v);return fr.map(j=>(A[j]-B[j])/2/h)});try{return [fr,N.solve(H.map((r,i)=>r.map((v,j)=>(v+H[j][i])/2)))]}catch{return null}};
  const lm={...m,link:"logit"};const st0=psi.map(()=>0);for(let j=0;j<Jn-1;j++)st0[j*a]=j-1;st0[q]=b;const lg=minim(lm,st0,q);
  const dirs=(base,V,ts,top)=>{const cand=[];const [fr,W]=V;fr.forEach((_,c)=>{const sd=Math.sqrt(W[c][c]);if(!(sd>0))return;for(const t of ts){const x=base.slice();fr.forEach((i,k2)=>{x[i]+=t*W[k2][c]/sd});const v=nllg(m,x);if(Number.isFinite(v))cand.push({x,v})}});cand.sort((x,y)=>x.v-y.v);let bb=null;for(const c of cand.slice(0,top)){const g=run(m,c.x);if(g&&(!bb||g.v<bb.v))bb=g}return bb};
  const VV=lg&&cov(lm,lg.x);if(VV){R.E=dirs(lg.x,VV,[-4,-2,2,4],4);R.F=dirs(lg.x,VV,[-8,-4,-2,2,4,8],8);R.G=dirs(lg.x,VV,[-6,-3,3,6],99);R.H=dirs(R.A?.x??lg.x,VV,[-4,-2,2,4],4);R.I=dirs(R.A?.x??lg.x,VV,[-6,-3,3,6],99);R.J=dirs(lg.x,VV,[-3,3],99)}
  R.K=null;
  let best=Math.min(...Object.values(R).map(g=>g?.v??1/0));let bx=null;
  const mx=m.X.reduce((t,x)=>t+x[k],0)/n;
  for(let t=0;t<60;t++){const st=psi.map(()=>0),sc=Math.exp(r()*4-1);st[q]=b;const o=k?0:1;st[nA+o]=psi[nA+o]*(r()*4-1)+z()*sc;const i0=Math.floor(r()*n);const c0=m.X[i0][k]*b+z()*sc;const qs=Array.from({length:Jn-1},()=>c0+z()*sc*1.5).sort((x,y)=>x-y);qs.forEach((v,j)=>{st[j*a]=v;if(nom)st[j*a+1]=0});const g=minim(m,st,q);if(g&&g.v<best-1e-6){best=g.v;bx=g.x}}
  tot.n++;for(const key of ["A","A0","C","E","F","G","H","I","J","K"]){if((R[key]?.v??1/0)>best+1e-5)miss[key]=(miss[key]||0)+1}
  for(const cmb of ["AC","ACE","ACF","ACG","ACH","ACI","ACJ","ACEH","ACGI","ACEFGHIJK"])if(Math.min(...[...cmb].map(c=>R[c]?.v??1/0))>best+1e-5){miss[cmb]=(miss[cmb]||0)+1;if(cmb==="ACEFGHIJK"&&(ex.l??=[]).length<8)ex.l.push([s,n,k,+b.toPrecision(4),((best-v0)/K).toFixed(3),((Math.min(...["A","C","E","F","G","H","I","J","K"].map(c=>R[c]?.v??1/0))-v0)/K).toFixed(3),bx?.map(v=>+v.toPrecision(3)),R.A?.x.map(v=>+v.toPrecision(3))])}
 }}
console.log(tot,miss);for(const l of ex.l||[])console.log(JSON.stringify(l));
