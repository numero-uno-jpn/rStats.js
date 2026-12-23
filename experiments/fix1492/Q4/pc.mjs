import{u,z,seed,gls}from'./util.mjs';import * as N from './now.mjs';import * as W from '../r5/lib/new.mjs';
const[,,sd,cnt,kind]=process.argv;seed(+sd);let tn=0,tw=0,n=0,bad={now:0,new:0},differ=0;const ex=[];
for(let q=0;q<+cnt;q++){const g=3+Math.floor(u()*8),y=[],v=[],id=[],inn=[];const t=[.02,.3,1][q%3],r=[-.6,0,.8][q%4%3];for(let i=0;i<g;i++){const a=z(),b=z();for(let j=1;j<=2;j++){if(u()<.15)continue;const vv=Math.exp(1.6*z()-2);id.push('g'+i);inn.push(j);v.push(vv);y.push(Math.sqrt(t)*(j===1?a:r*a+Math.sqrt(1-r*r)*b)+Math.sqrt(vv)*z())}}
const k=y.length;if(k<4)continue;const c=kind==='CS';const o=c?{random:'~ inn | id',struct:'CS',data:{id,inn}}:{random:['~ 1 | id','~ 1 | obs'],data:{id,obs:y.map((_,i)=>i)}};const X=y.map(()=>[1]);
const own=(a,b)=>gls(y,X,y.map((_,i)=>y.map((_,j)=>(i===j?v[i]:0)+(c?(id[i]===id[j]?(inn[i]===inn[j]?a:a*b):0):(id[i]===id[j]?a:0)+(i===j?b:0)))),true).ll+.5*Math.log(k);
const gb=c?Array.from({length:81},(_,i)=>-1+i/40):[0,...Array.from({length:50},(_,i)=>1e-4*1.27**i)];
const pr=a=>{let b=-1e9,at=0;gb.forEach((w,i)=>{const l=own(a,w);if(l>b){b=l;at=i}});let lo=gb[Math.max(0,at-1)],hi=gb[Math.min(gb.length-1,at+1)];for(let i=0;i<45;i++){const m1=lo+(hi-lo)*.382,m2=lo+(hi-lo)*.618;own(a,m1)>own(a,m2)?hi=m2:lo=m1}return Math.max(b,own(a,(lo+hi)/2))};
let f;try{f=N.rmaMv(y,v,o)}catch{continue}n++;const comp=c?{tau2:1}:{sigma2:1};const res={};
for(const[nm,L]of[['now',N],['new',W]]){let t0=performance.now();const ff=L.rmaMv(y,v,o);t0=performance.now();const ci=L.confintRmaMv(ff,comp).random[0];const d=performance.now()-t0;nm==='now'?tn+=d:tw+=d;res[nm]=[ci['ci.lb'],ci['ci.ub']];const cut=ff['fit.stats'].REML.ll-1.920729410347062;let wrong=false;for(const x of res[nm]){if(x===0){if(pr(0)<cut-1e-5)wrong=true}else if(!(Math.abs(pr(x)-cut)<1e-5))wrong=true}
const out=res[nm][1]*1.02;if(pr(out)>cut+1e-4)wrong=wrong||'beyond';if(wrong){bad[nm]++;if(ex.length<8)ex.push([nm,q,res[nm],pr(res[nm][1])-cut,f.tau2+''+f.sigma2,wrong].join(' '))}}
if(Math.abs(res.now[1]/res.new[1]-1)>1e-6||Math.abs(res.now[0]-res.new[0])>1e-6)differ++}
console.log({kind,n,bad,differ,msNow:tn/n,msNew:tw/n});console.log(ex.join('\n'))
