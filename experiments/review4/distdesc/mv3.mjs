import * as N from '../lib/new.mjs'; import * as O from '../lib/old.mjs'; import {rng,rd} from './lib.mjs';
const r=rng(+process.argv[2]||7);const lu=(a,b)=>10**(a+(b-a)*r());const c={};const say=(k,...a)=>{c[k]=(c[k]||0)+1;if(c[k]<8)console.log(k,...a)};
const T0=Date.now(); let n=0;
const simpson=(f,lo,hi,M)=>{const h=(hi-lo)/M;let S=0;for(let i=0;i<=M;i++)S+=f(lo+i*h)*(i===0||i===M?1:i%2?4:2);return S*h/3};
// one-factor: corr_ij = l_i l_j
function ref(a,b,l,df){const k=a.length,sd=l.map(v=>Math.sqrt(1-v*v));
 const inner=s=>simpson(x=>{let p=N.dnorm(x);for(let i=0;i<k&&p>0;i++){const A=(a[i]===-Infinity?a[i]:a[i]*s),B=b[i]===Infinity?b[i]:b[i]*s;p*=N.pnorm((B-l[i]*x)/sd[i])-N.pnorm((A-l[i]*x)/sd[i])}return p},-8.5,8.5,120);
 if(df===Infinity)return inner(1);
 // u uniform via z normal: s=sqrt(qchisq(Phi(z))/df)
 return simpson(z=>N.dnorm(z)*inner(Math.sqrt(N.qchisq(z,df,{}).constructor===Number?N.qchisq(N.pnorm(z),df)/df:0)),-7,7,140);}
while(Date.now()-T0<60000){n++;const k=3+Math.floor(r()*3);const l=Array.from({length:k},()=>(r()*2-1)*.9);const corr=l.map((x,i)=>l.map((y,j)=>i===j?1:x*y));
 const df=r()<.2?Infinity:r()<.4?lu(-1,1):lu(0,4); const w=df<2?lu(0,2):1; const a=[],b=[];for(let i=0;i<k;i++){const u=r();const x=(r()-.7)*4*w,y=(r()+.2)*3*w;a.push(u<.4?-Infinity:Math.min(x,y));b.push(u>.8?Infinity:Math.max(x,y))}
 const sds=l.map(()=>r()<.5?1:lu(-4,4));const useS=r()<.5;
 const A=useS?a.map((v,i)=>v*sds[i]):a,B=useS?b.map((v,i)=>v*sds[i]):b;const o=useS?{sigma:corr.map((row,i)=>row.map((v,j)=>v*sds[i]*sds[j]))}:{corr};
 const t=ref(a,b,l,df);const p=N.pmvt(A,B,df,o);const d=Math.abs(p.value-t);
 if(d>Math.max(3e-6,2*p.error))say('pmvt',k,df,JSON.stringify(a),JSON.stringify(b),JSON.stringify(l),'new',p.value,p.error,'ref',t,'old',O.pmvt(A,B,df,o).value);}
console.log(n,c);
