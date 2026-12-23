import * as N from '../lib/new.mjs';import * as M from '../lib/mid.mjs';import * as O from '../lib/old.mjs';
console.warn=()=>{};
let s=9;const U=()=>{s=(s*1103515245+12345)%2147483648;return s/2147483648};const R=k=>Math.floor(U()*k);const G=()=>Math.sqrt(-2*Math.log(U()+1e-12))*Math.cos(6.283185*U());
const med=a=>{const b=[...a].sort((x,y)=>x-y),n=b.length;return n%2?b[(n-1)/2]:(b[n/2-1]+b[n/2])/2};
// reference, delta=0
function ref(x,y,f,iter){const n=x.length,ns=Math.max(2,Math.min(n,Math.floor(f*n+1e-7)));let rw=Array(n).fill(1),fit;for(let it=0;it<=iter;it++){fit=[];let nl=0,nr=ns-1;for(let i=0;i<n;i++){while(nr<n-1&&x[i]-x[nl]>x[nr+1]-x[i]){nl++;nr++}
 if(i&&x[i]===x[i-1]){fit[i]=fit[i-1];continue}
 const h=Math.max(x[i]-x[nl],x[nr]-x[i]),h9=.999*h,h1=.001*h;let w=[],a=0,j,sx=0;for(j=nl;j<n;j++){const r=Math.abs(x[j]-x[i]);w[j]=0;if(r<=h9){w[j]=(r<=h1?1:(1-(r/h)**3)**3)*rw[j];a+=w[j]}else if(x[j]>x[i])break}
 const last=j-1;if(a<=0){fit[i]=y[i];continue}for(let k=nl;k<=last;k++){w[k]/=a;sx+=w[k]*x[k]}
 if(h>0){let b=x[i]-sx,c=0;for(let k=nl;k<=last;k++)c+=w[k]*(x[k]-sx)**2;if(Math.sqrt(c)>.001*(x[n-1]-x[0])){b/=c;for(let k=nl;k<=last;k++)w[k]*=b*(x[k]-sx)+1}}
 let t=0;for(let k=nl;k<=last;k++)t+=w[k]*y[k];fit[i]=t}
 if(it>=iter)break;const r=y.map((v,i)=>Math.abs(v-fit[i]));const sz=Math.max(...y.map(Math.abs));const m=6*med(r);if(m<1e-7*r.reduce((a,b)=>a+b,0)/n)break;rw=r.map(v=>v<=.001*m?1:v>.999*m?0:(1-(v/m)**2)**2)}
 return fit}
const c={};const nt=(k,m)=>(c[k]??=[]).push(m);let tot=0;
for(let r=0;r<4000;r++){const n=4+R(25);const kd=R(4);const x=Array.from({length:n},()=>kd==0?R(8):kd==1?U()*10:kd==2?R(40)/10:Math.exp(3*U())).sort((a,b)=>a-b);const yk=R(4);const y=x.map((v)=>yk==0?G():yk==1?2*v+(U()<.3?G():0):yk==2?R(4):100+v+.01*G());const f=[.1,.2,.4,2/3,1][R(5)],iter=R(5);tot++;
 const a=N.lowess(x,y,{f,iter,delta:0}).y,b=ref(x,y,f,iter);const sc=Math.max(...y.map(Math.abs));const d=Math.max(...a.map((v,i)=>Math.abs(v-b[i])));
 const o=O.lowess(x,y,{f,iter,delta:0}).y;const dn=Math.max(...a.map((v,i)=>Math.abs(v-o[i])));
 if(d>1e-8*sc)nt('ref yk'+yk+' it'+(iter>0),{d,dn,f,iter,x,y});
 if(dn>1e-8*sc)nt('old yk'+yk+' it'+(iter>0),{dn,d,f,iter,x,y});
 // unit
 for(const [u,v] of [[3,1],[1,.1],[1e-6,1e6],[.7,.3]]){const z=N.lowess(x.map(q=>q*u),y.map(q=>q*v),{f,iter,delta:0}).y.map(q=>q/v);const e=Math.max(...a.map((q,i)=>Math.abs(q-z[i])));if(e>1e-7*sc)nt('unit yk'+yk+' kd'+kd,{e,u,v,f,iter,x,y});}
 const cst=N.lowess(x,y.map(q=>q+1000),{f,iter,delta:0}).y.map(q=>q-1000);const e=Math.max(...a.map((q,i)=>Math.abs(q-cst[i])));if(e>1e-7*sc)nt('shift1000 yk'+yk+' kd'+kd,{e,f,iter,x,y,a,cst});
}
console.log(tot);for(const [k,v] of Object.entries(c)){v.sort((a,b)=>a.x.length-b.x.length);console.log(k,v.length,JSON.stringify(v[0]).slice(0,900))}
{const x=[1,2,3,4,5,6],y=[1,3,2,5,4,9];console.log(N.lowess(x,y,{f:.6,iter:3,delta:0}),ref(x,y,.6,3))}
// nearly exact data with large scale: residuals real but small relative to y
for(const [L,n] of [[N,'N'],[M,'M'],[O,'O']]){const x=Array.from({length:21},(_,i)=>i),y=x.map(i=>1e6+[0,1e-7,-1e-7,2e-7,3e-7][i*7%5]);y[10]+=1e-5;console.log(n,L.lowess(x,y,{f:.4,iter:3}).y.slice(8,13).map(v=>v-1e6))}
// default delta, large n sims vs old
let dd=0;for(let r=0;r<400;r++){const n=50+R(400);const x=Array.from({length:n},()=>r%2?U()*10:R(60)),y=x.map(v=>Math.sin(v)+(U()<.1?20:.2)*G());const a=N.lowess(x,y,{f:[.02,.1,.3,.6][r%4]}).y,b=O.lowess(x,y,{f:[.02,.1,.3,.6][r%4]}).y;if(a.some((v,i)=>v!==b[i]&&Math.abs(v-b[i])>1e-9)){dd++}}console.log('default diff old',dd);
// rank
const mo=(x,nl,tm)=>{const miss=v=>v===null||v===undefined||Number.isNaN(v)||v==='';const id=x.map((_,i)=>i);let ok=id.filter(i=>!miss(x[i]));const ms=id.filter(i=>miss(x[i]));const res=Array(x.length).fill(null);
 const srt=[...ok].sort((a,b)=>x[a]-x[b]||a-b);const rk=new Map();for(const i of ok){const less=ok.filter(j=>x[j]<x[i]).length,eq=ok.filter(j=>x[j]===x[i]);const pos=eq.indexOf(i);rk.set(i,tm=='min'?less+1:tm=='max'?less+eq.length:tm=='first'?less+1+pos:tm=='last'?less+eq.length-pos:less+(eq.length+1)/2)}
 const k=ms.length;for(const i of ok)res[i]=rk.get(i)+(nl===false?k:0);ms.forEach((i,j)=>res[i]=nl==='keep'?NaN:(nl===false?0:ok.length)+j+1);return nl===null||nl==='null'?ok.map(i=>res[i]):res};
for(const nl of [true,false,'keep','NA',null,'na','k','ke','','true','TRUE'])for(const tm of ['average','first','last','max','min']){const x=[3,NaN,1,3,null,2,1,'',5,3];let a;try{a=N.rank(x,{naLast:nl,tiesMethod:tm})}catch(e){a='E '+e.message.slice(0,90)}let o;try{o=O.rank(x,{naLast:nl,tiesMethod:tm})}catch(e){o='E '+e.message.slice(0,90)}const b=mo(x,nl,tm);const J=v=>typeof v=='string'?v:v.map(String).join();if(J(a)!==J(b))console.log('rank',nl,tm,J(a),'| def',J(b),'| old',J(o))}
console.log(N.rank([3,1,3,2]),['random'].map(t=>N.rank([1,1,2],{tiesMethod:t})), N.rank([1,2,2],{tiesMethod:'av'}));
