import {L,N,O,M,js,t,u,z,short,seed} from "./common.mjs";
seed(+(process.argv[2]??4));const T0=Date.now();
export function crossings(x,y){ // exhaustive, distinct values; returns [[sLow,sHigh]] intervals of zero crossing upward, AB-mean incremental
 const m=x.length,n=y.length,NN=m+n;const sc=r=>Math.min(r,NN+1-r);
 const P=[];for(let i=0;i<m;i++)for(let j=0;j<n;j++){const q=x[i]/y[j];if(q>0)P.push([q,i])}P.sort((a,b)=>a[0]-b[0]);
 const s0=P[0][0]/2;const v=x.map(a=>a/s0);const all=v.concat(y).map((a,i)=>[a,i]).sort((a,b)=>a[0]-b[0]);const rk=new Array(NN);all.forEach((a,k)=>rk[a[1]]=k+1);
 let S=0;for(let i=0;i<m;i++)S+=sc(rk[i]);let tot=0;for(let r=1;r<=NN;r++)tot+=sc(r);const mean=tot*m/n/ (NN/n);
 const out=[];let neg=S<mean?0:undefined,pos=0,npos=0,nneg=0;
 for(let k=0;k<P.length;k++){const i=P[k][1];const nr=rk[i]+(x[i]>0?-1:1);S+=sc(nr)-sc(rk[i]);rk[i]=nr;const f=S-mean;if(f<-1e-9){neg=k;nneg++}else if(f>1e-9){npos++;if(neg!==undefined){out.push([P[neg+1>k?k:neg+1][0],P[k][0]]);neg=undefined}}}
 return {out,npos,nneg,lo:P[0][0],hi:P[P.length-1][0],n:P.length};}
const gens={logn:(q)=>Math.exp(q*z()),unif:q=>1+u(),exp:q=>-Math.log(u())*q,shift:q=>10+q*z(),gam:q=>5+Math.abs(z())*q,neg:q=>-Math.exp(q*z())};
const st={};let i=0;const names=Object.keys(gens);const sh={};
const N0=(process.argv[3]??"260,290").split(",").map(Number);
while(Date.now()-T0<9000){i++;const g1=names[Math.floor(u()*names.length)];const n=N0[0]+Math.floor(u()*(N0[1]-N0[0]));const q1=.2+u(),q2=u()<.5?q1:.2+u();const k=Math.exp(z()*.3);
 const x=Array.from({length:n},()=>k*gens[g1](q1)),y=Array.from({length:n},()=>gens[g1](q2));
 const E=crossings(x,y);const ans=(e)=>!(e>0)?"NaN":E.out.some(([a,b])=>e>=a-2e-4&&e<=b+2e-4)?"crossing":(e<=E.lo*1.0001+1e-4||e>=E.hi*.9999-1e-4)?(E.out.length?"END though crossings":"end, none exist"):"other";
 const a=ans(t(()=>N.ansariTest(x,y,{confInt:true}).estimate)),b=ans(t(()=>M.ansariTest(x,y,{confInt:true}).estimate)),c=ans(t(()=>O.ansariTest(x,y,{confInt:true}).estimate));
 const key="new "+a+" | mid "+b+" | old "+c;st[key]=(st[key]??0)+1;if(a!=="crossing"&&E.out.length&&(sh[key]=(sh[key]??0)+1)<4)if(sh[key]<4){const F=js({x,y});globalThis.K=(globalThis.K??0)+1;console.log(K,"lo",E.lo,"hi",E.hi);}console.log(key,g1,"n",n,"#cross",E.out.length,"steps",E.n,"neg",E.nneg,"pos",E.npos,js(E.out.slice(0,3)),N.ansariTest(x,y,{confInt:true}).estimate);
}
console.log(i,st);
