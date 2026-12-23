// rmaMv structures: random tries vs own multi-start on own likelihood
import * as N from '../lib/new.mjs';import * as M from '../lib/mid.mjs';import * as O from '../lib/old.mjs';import{u,z,seed,gls,rel}from'./util.mjs';
seed(+process.argv[2]||1);const T0=Date.now();let n={},cnt={};const ex={};let tm=0;
const note=(k,o)=>{cnt[k]=(cnt[k]||0)+1;k.startsWith('new')&&(ex[k]??=[]).length<4&&ex[k].push(o)};
const nm=(f,x0,step)=>{ // Nelder-Mead max
 const d=x0.length;let S=[x0,...x0.map((_,i)=>x0.map((v,j)=>i===j?v+step:v))].map(x=>({x,f:f(x)}));
 for(let it=0;it<250*d;it++){S.sort((a,b)=>b.f-a.f);if(S[0].f-S[d].f<1e-10)break;const c=x0.map((_,j)=>S.slice(0,d).reduce((s,q)=>s+q.x[j]/d,0));const at=t=>{const x=c.map((v,j)=>v+t*(S[d].x[j]-v));return{x,f:f(x)}};
 const r=at(-1);if(r.f>S[0].f){const e=at(-2);S[d]=e.f>r.f?e:r}else if(r.f>S[d-1].f)S[d]=r;else{const k=at(r.f>S[d].f?-.5:.5);if(k.f>Math.max(r.f,S[d].f))S[d]=k;else S=S.map((q,i)=>i?(()=>{const x=q.x.map((v,j)=>S[0].x[j]+.5*(v-S[0].x[j]));return{x,f:f(x)}})():q)}}
 S.sort((a,b)=>b.f-a.f);return S[0]};
const kinds=['2s','nested','CS','HCS','DIAG','UN','AR','HAR','ID'];
while(Date.now()-T0<50000){const kind=process.argv[3]?process.argv[3]:kinds[Math.floor(u()*kinds.length)];const G=3+Math.floor(u()*5),J=2+Math.floor(u()*2);const id=[],inn=[];
for(let g=0;g<G;g++)for(let j=0;j<J;j++)if(u()<.85){id.push('g'+g);inn.push(j+1)}
const k=id.length;if(k<5||new Set(inn).size<J||new Set(id).size<3)continue;
const sp=u()*1.2;const v=id.map(()=>+(10**(sp*z()-1)).toPrecision(3));const b=Object.fromEntries(id.map(g=>[g,z()*.7*(u()<.6)]));const y=id.map((g,i)=>+(b[g]+Math.sqrt(v[i])*z()+.5*z()*(inn[i]===1)).toFixed(3));
const reml=u()<.5,X=y.map(()=>[1]);const data={id,inn,obs:id.map((_,i)=>'o'+i)};
let o={method:reml?'REML':'ML',data},build,starts,nT;const same=(a,i,j)=>a[i]===a[j];
if(kind==='2s'){o.random=['~ 1 | id','~ 1 | inn'];nT=2;build=w=>(i,j)=>w[0]**2*same(id,i,j)+w[1]**2*same(inn,i,j)}
else if(kind==='nested'){o.random='~ 1 | id/obs';nT=2;build=w=>(i,j)=>w[0]**2*same(id,i,j)+w[1]**2*(i===j)}
else{o.random='~ inn | id';o.struct=kind;const het=['HCS','DIAG','UN','HAR'].includes(kind);const nt=het?J:1,nr=kind==='UN'?J*(J-1)/2:(kind==='DIAG'||kind==='ID')?0:1;nT=nt+nr;
 const lo=kind==='CS'||kind==='HCS'?-1/(J-1):-1;
 if(kind==='UN')build=w=>{const L=Array.from({length:J},()=>Array(J).fill(0));let q=0;for(let a=0;a<J;a++)for(let b=0;b<=a;b++)L[a][b]=w[q++];return(i,j)=>{if(!same(id,i,j))return 0;let s=0;for(let c=0;c<J;c++)s+=L[inn[i]-1][c]*L[inn[j]-1][c];return s}};
 else build=w=>{const r=nr?lo+(1-lo)*(1+Math.sin(w[nt]))/2:0;return(i,j)=>{if(!same(id,i,j))return 0;const a=inn[i]-1,b=inn[j]-1,ta=w[het?a:0],tb=w[het?b:0];if(a===b)return ta*ta;return Math.abs(ta*tb)*(['AR','HAR'].includes(kind)?Math.sign(r)**Math.abs(a-b)*Math.abs(r)**Math.abs(a-b):r)}}}
const f=w=>{const c=build(w);const Mm=y.map((_,i)=>y.map((_,j)=>c(i,j)+(i===j?v[i]:0)));return gls(y,X,Mm,reml).ll+(reml?.5*Math.log(k):0)};
let best=-Infinity,bw;for(const s0 of[.05,.4,1.5])for(let r=0;r<3;r++){const m=nm(f,Array.from({length:nT},()=>s0*(.3+1.4*u())*(u()<.3?-1:1)),.3);if(m.f>best){best=m.f;bw=m.x}}
{const m=nm(f,bw,.05);if(m.f>best){best=m.f;bw=m.x}}
n[kind]=(n[kind]||0)+1;
for(const[nme,L]of[['new',N],['mid',M],['old',O]]){let g;const t=Date.now();try{g=L.rmaMv(y,v,o)}catch(e){note(nme+' '+kind+' err '+e.message.slice(0,80),{y,v,o});continue}if(nme==='new')tm+=Date.now()-t;
const l=g['fit.stats'][o.method].ll;if(best-l>1e-5)note(nme+' '+kind+' short',{y,v,o,s:g.sigma2,t:g.tau2,rho:g.rho,l,best,bw,d:best-l});
if(nme==='new'&&l-best>1e-4)note('ref short '+kind,{d:l-best,l,g:[g.sigma2,g.tau2,g.rho],y,v,o})}}
console.log(n,cnt,tm);console.log(JSON.stringify(ex,(k,v)=>typeof v==='number'?+v.toPrecision(8):v).slice(0,7000));
