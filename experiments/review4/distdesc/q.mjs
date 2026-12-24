import * as N from '../lib/new.mjs'; import * as O from '../lib/old.mjs'; import {rng,rd} from './lib.mjs';
const r=rng(+process.argv[2]||3);const c={};const say=(k,...a)=>{c[k]=(c[k]||0)+1;if(c[k]<5)console.log(k,...a.map(x=>(typeof x==='string'?x:JSON.stringify(x))?.slice(0,300)))};const pick=a=>a[Math.floor(r()*a.length)];
for(let it=0;it<3000;it++){const k=8+Math.floor(r()*20),n=pick([5,10,20,50,100]),p=r()*.6;const x=Array.from({length:k},()=>N.qbinom(r(),n,p));if(x.reduce((a,b)=>a+b)===0||x.every(v=>v===n))continue;
 for(const type of ['p','np']){const q=N.qcc(x,{type,sizes:n});const oc=N.ocCurves(q);const g=oc.grid??oc.p;const lcl=q.limits.lcl[0],ucl=q.limits.ucl[0];
  for(const i of [10,37,60]){let b=0;for(let j=0;j<=n;j++){const s=type==='p'?j/n:j;if(s>=lcl&&s<=ucl)b+=N.dbinom(j,n,oc.grid[i])}if(Math.abs(b-oc.beta[i])>1e-10)say('oc '+type,x,n,lcl,ucl,oc.grid[i],b,oc.beta[i])}}
 for(const type of ['c','u']){const q=N.qcc(x,{type,sizes:type==='u'?n:1});const oc=N.ocCurves(q);const lcl=q.limits.lcl[0],ucl=q.limits.ucl[0];const i=Math.floor(oc.grid.length/2);let b=0;const sc=type==='u'?n:1;for(let j=0;j<2000;j++)if(j/sc>=lcl&&j/sc<=ucl)b+=N.dpois(j,oc.grid[i]);if(Math.abs(b-oc.beta[i])>1e-10)say('oc '+type,x,n,lcl,ucl,oc.grid[i],b,oc.beta[i])}
 // np with new sizes
 const sizes=r()<.5?Array(k).fill(n):Array.from({length:k},()=>n+Math.floor(r()*20));const x2=x.map((v,i)=>Math.min(v,sizes[i]));const ns=[n*2,n+3,n],nd=ns.map(m=>N.qbinom(r(),m,p));const Q=N.qcc(x2,{type:'np',sizes,newdata:nd,newsizes:ns});const pp=x2.reduce((a,b)=>a+b,0)/sizes.reduce((a,b)=>a+b,0);
 const all=[...x2,...nd],as=[...sizes,...ns];const cen=as.map(m=>m*pp);const at=(v,i)=>v.length===1?v[0]:v[i];
 as.forEach((m,i)=>{const s=Math.sqrt(m*pp*(1-pp));const L=Math.max(0,cen[i]-3*s),U=Math.min(m,cen[i]+3*s);if(Math.abs(at(Q.limits.lcl,i)-L)>1e-9||Math.abs(at(Q.limits.ucl,i)-U)>1e-9)say('np limits',i,k,m,[L,U],[at(Q.limits.lcl,i),at(Q.limits.ucl,i)],sizes[0]===sizes[1])});
 // runs brute
 const runs=(s,cc,L)=>{const a=[],b=[];let side=0,len=0;s.forEach((v,i)=>{const d=Math.abs(v-cc[i])<1e-9?0:Math.sign(v-cc[i]);if(d&&d===side)len++;else{side=d;len=d?1:0}if(len>=L)(d>0?a:b).push(i+1)});return[...a,...b]};
 const R=runs(all,cen,7);if(JSON.stringify(R)!==JSON.stringify(Q.violations.violatingRuns??Q.violations.runs))say('np runs',R,Q.violations,all,as);
 // xbar runs in decimals vs ints
 const G=Array.from({length:25},()=>Array.from({length:pick([3])},()=>Math.round(50+r()*6-3+ (r()<.0?1:0))));for(const type of ['xbar','R','S']){const a=N.qcc(G,{type}),b=N.qcc(G.map(g=>g.map(v=>v/10+pick([0]))),{type}),e=N.qcc(G.map(g=>g.map(v=>v*1e-3+2000)),{type});if(JSON.stringify(a.violations)!==JSON.stringify(b.violations))say('qcc unit '+type,a.violations,b.violations,G);if(JSON.stringify(a.violations)!==JSON.stringify(e.violations))say('qcc origin '+type,a.violations,e.violations)}
 // capability
 const q1=N.qcc(G,{type:'xbar'});const pc=N.processCapability(q1,[44,57],{target:48});if(it===0)console.log(JSON.stringify(pc).slice(0,700));
}
console.log(c);
