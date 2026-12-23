import * as N from '../lib/new.mjs';import * as O from '../lib/old.mjs';import{rng,norm,brute}from'./lib.mjs';
const T0=Date.now();
const day=864e5;const D0=Date.UTC(2015,0,1);
for(const [name,mk] of [
 ['epoch ms over 5y, integer y',(r)=>D0+day*Math.floor(r()*1800)],
 ['epoch s over 5y',(r)=>(D0+day*Math.floor(r()*1800))/1000],
 ['epoch ms yearly',(r)=>Date.UTC(2015+Math.floor(r()*6),0,1)],
 ['yen 2000-2004 million',(r)=>(2000+Math.floor(r()*5))*1e6],
 ['year 2000-2004',(r)=>(2000+Math.floor(r()*5))],
 ['1e13+ , 0..9e13',(r)=>1e13*(1+Math.floor(r()*9))],
]){const c={};let eg;for(let s=1;s<=250;s++){const r=rng(s*31+5);const n=12+Math.floor(r()*30);const x=Array.from({length:n},()=>mk(r));const lo=Math.min(...x),hi=Math.max(...x);const y=x.map(a=>Math.floor(3*(a-lo)/(hi-lo)+4*r()));const z=x.map(()=>Math.floor(r()*2));
const tau=[.25,.5,.75,.9][s%4];const X=x.map((a,i)=>[1,(a-lo)/(hi-lo),z[i]]);const{best}=brute(X,y,y.map(()=>1),tau);
for(const[l,L]of[['new',N],['old',O]])for(const m of ['br','fn']){let k;try{const f=L.rq('y~x+z',{x,y,z},{tau,method:m});k=f.rho>best+1e-6*Math.max(1,best)?'NOTMIN':'ok';if(k==='NOTMIN'&&l==='new'&&m=='br'&&(!eg||x.length<eg.x.length))eg={x,y,z,tau,rho:f.rho,best}}catch(e){k=e.message.slice(0,30)}c[l+m+' '+k]=(c[l+m+' '+k]??0)+1}}
console.log(name,JSON.stringify(c),JSON.stringify(eg))}
console.log(Date.now()-T0)
