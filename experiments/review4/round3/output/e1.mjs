import {L,N,O,M,js,t,u,z,short,seed} from "./common.mjs";
seed(+(process.argv[2]??4));const T0=Date.now();
// AB - mean, independent: scores min(rank, N+1-rank) with midrank averaging of scores
function ab(x,y,s){const v=x.map(a=>a/s).concat(y),n=v.length,idx=v.map((_,i)=>i).sort((i,j)=>v[i]-v[j]);let S=0,tot=0;for(let a=0;a<n;){let b=a;while(b<n&&v[idx[b]]===v[idx[a]])b++;const r=(a+1+b)/2,sc=Math.min(r,n+1-r);for(let k=a;k<b;k++){tot+=sc;if(idx[k]<x.length)S+=sc}a=b}return S-tot*x.length/n;}
const gens={logn:(q)=>Math.exp(q*z()),unif:q=>1+u(),exp:q=>-Math.log(u())*q,shift:q=>10+q*z(),gam:q=>5+Math.abs(z())*q,neg:q=>-Math.exp(q*z()),round:q=>Math.round(100*Math.exp(q*z()))/10+.1,beta:q=>u()<.5?1+u()*.1:5+u()*.1,mixed:q=>z()*q+.3};
const st={};let i=0;
while(Date.now()-T0<50000){i++;const names=Object.keys(gens),g1=names[Math.floor(u()*names.length)],g2=u()<.6?g1:names[Math.floor(u()*names.length)];const n=[258,270,300][Math.floor(u()*3)],m=u()<.85?n:n-3;const q1=.3+u(),q2=.3+u();
 const x=Array.from({length:m},()=>gens[g1](q1)),y=Array.from({length:n},()=>gens[g2](q2));
 const r=Object.fromEntries(Object.entries(L).map(([k,mm])=>{const a=Date.now();const o=t(()=>mm.ansariTest(x,y,{confInt:true}));return [k,typeof o==="string"?{estimate:o,confInt:[],p:0,ms:0}:{estimate:o.estimate,confInt:o.confInt,p:o.pValue,ms:Date.now()-a}]}));
 const e=r.new.estimate;const same=e===r.mid.estimate,ci=js(r.new.confInt)===js(r.mid.confInt);
 let ok="NaN";if(e>0){const d=Math.max(2e-4,1e-6*e);const lo=[],hi=[];for(let k=0;k<=20;k++){lo.push(Math.sign(ab(x,y,Math.max(e-d*k/20,1e-9))));hi.push(Math.sign(ab(x,y,e+d*k/20)))}ok=lo.includes(-1)&&hi.includes(1)?"cross":[...lo,...hi].every(v=>v===0)?"zero":"NOT"}
 const key=(m===n?"eq ":"uneq ")+ok+(same?" same":" diff")+(ci?"":" CIDIFF");st[key]=(st[key]??0)+1;
 if(ok==="NOT"||!ci||(m===n&&!same&&(st[key]<4)))console.log(key,g1,g2,m,n,"new",e,"mid",r.mid.estimate,"old",r.old.estimate,"ratio of medians|x|/|y|",(N.median(x.map(Math.abs))/N.median(y.map(Math.abs))).toFixed(3),r.new.ms,r.mid.ms);
}
console.log(i,st);
