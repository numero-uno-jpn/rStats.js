import{N,O,U,G,T,rd,ad,solve,f6,seed}from'./h.mjs';
const lim=Date.now()+25000;seed(+process.argv[2]);
const S0=4;const dif=(v,d)=>{for(let k=0;k<d;k++)v=v.slice(1).map((w,i)=>w-v[i]);if(globalThis.DD)v=v.slice(S0).map((w,i)=>w-v[i]);return v};globalThis.DD=1;
function gls(x,X,ar,ma,d,s2){const w=dif(x,d),W=X.map(c=>dif(c,d));const n=w.length;const L=3000,psi=new Float64Array(L);const m=[1,...ma];for(let j=0;j<L;j++){let v=j<m.length?m[j]:0;ar.forEach((a,k)=>{if(j-k-1>=0)v+=a*psi[j-k-1]});psi[j]=v}
 const g=Array.from({length:n},(_,k)=>{let v=0;for(let j=0;j+k<L;j++)v+=psi[j]*psi[j+k];return v});
 const S=w.map((_,i)=>w.map((_,j)=>g[Math.abs(i-j)]));const {X:R,ld}=solve(S,w.map((v,i)=>[v,...W.map(c=>c[i])]));
 const k=X.length;const A=W.map(a=>W.map((_,j)=>a.reduce((q,v,i)=>q+v*R[i][1+j],0))),b=W.map(a=>[a.reduce((q,v,i)=>q+v*R[i][0],0)]);const beta=solve(A,b).X.map(r=>r[0]);const V=solve(A,A.map((_,i)=>A.map((_,j)=>+(i==j)))).X;
 const e=w.map((v,i)=>v-beta.reduce((a,q,j)=>a+q*W[j][i],0));const y=solve(S,e.map(v=>[v])).X;const q=e.reduce((a,v,i)=>a+v*y[i][0],0);
 const sg=q/n;return{beta,se:V.map((r,i)=>Math.sqrt(sg*r[i])),ll:-.5*(n*Math.log(2*Math.PI*sg)+ld+n)}}
let c=0,bad={};
while(Date.now()<lim){const n=20+Math.floor(U()*40);const d=1+(U()<.3);const ord=[[1,0],[0,1],[0,0],[1,1]][Math.floor(U()*4)];
 const kind=Math.floor(U()*3);const x=[Array.from({length:n},(_,t)=>kind==0?45000+7*t+Math.floor(U()*5):kind==1?1013+G()*8:20000+G()*300)];
 let l=100;const sig=[1,20][Math.floor(U()*2)];const y=Array.from({length:n},(_,t)=>{l+=G()*sig;return l+.3*G()*sig});
 const r={};for(const[nm,L]of[['old',O],['new',N]]){const f=T(()=>L.arima(y,{order:[ord[0],d,ord[1]],seasonal:{order:[0,1,0],period:4},xreg:x}));if(f.err){r[nm]=f.err;continue}
  const g=gls(y,x,f.coef.slice(0,ord[0]),f.coef.slice(ord[0],ord[0]+ord[1]),d);const i=ord[0]+ord[1];r[nm]={b:f.coef[i],gb:g.beta[0],se:Math.sqrt(f.varCoef[i][i]),gse:g.se[0],ll:f.loglik,gll:g.ll,arma:f.coef.slice(0,i)}}
 c++;const q=r.new;if(typeof q=='string'){console.log(q);continue}const rt=q.se/q.gse;const ro=r.old.se/r.old.gse;
 const k=kind+'/'+d;bad[k]??=[0,0,0,0];bad[k][0]++;if(!(Math.abs(rt-1)<.1))bad[k][1]++;if(!(Math.abs(ro-1)<.1))bad[k][2]++;
 if(!(Math.abs(rt-1)<.1)&&Math.abs(q.arma[0]??0)<.9){bad[k][3]++;if(bad[k][3]<4)console.log(kind,d,n,ord,sig,f6([rt,ro,q.b,q.gb,q.se,q.gse,q.ll,q.gll]),f6(q.arma))}}
console.log(c,bad)
