import * as N from '../lib/new.mjs';import * as O from '../lib/old.mjs';import{rng,norm}from'./lib.mjs';
const T0=Date.now(),c={},sh={};const rec=(k,ok,info)=>{(c[k]??={ok:0,BAD:0})[ok?'ok':'BAD']++;if(!ok&&(sh[k]=(sh[k]??0)+1)<=2)console.log(k,JSON.stringify(info))};
const near=(a,b,t=1e-4)=>a.every((v,i)=>v===b[i]||(isNaN(v)&&isNaN(b[i]))||Math.abs(v-b[i])<=t*(1e-6+Math.abs(b[i])));
const fl=(L,f,d,o,k=[1,1,1],ks=1)=>{const g=L.rlm(f,d,o);const se=g.covariance.map((r,i)=>Math.sqrt(r[i]));return{v:[...Object.values(g.coefficients).map((v,i)=>v/k[i]),...se.map((v,i)=>v/k[i]),g.scale/ks],g}};
for(let s=1;Date.now()-T0<50000;s++){const r=rng(s*373587883);const n=12+Math.floor(r()*30),tied=r()<.4;const v=()=>tied?Math.floor(r()*6):norm(r);const x=Array.from({length:n},v),z=x.map(()=>r()<.5?1:0);const y=x.map((a,i)=>3+a+.5*z[i]+v()*.7+(r()<.1?20*(r()-.3):0));
const psi=['huber','hampel','bisquare'][s%3],method=r()<.25?'MM':'M',scaleEst=r()<.7?'MAD':'Huber',wt=r()<.5?['inv','case'][Math.floor(r()*2)]:null;const w=wt?x.map(()=>wt==='case'?1+Math.floor(r()*3):.4+r()*2):null;
const o={psi:method==='MM'?'bisquare':psi,method,scaleEst:method==='MM'?'MAD':scaleEst,acc:1e-8,maxit:500,...(method==='MM'?{}:{init:r()<.8?'ls':'lts'})};const f='y~x+z';const wo=w?{weights:w,wtMethod:wt}:{};
let A;try{A=fl(N,f,{x,y,z},{...o,...wo})}catch(e){let k;try{fl(O,f,{x,y,z},{...o,...wo});k='oldok'}catch(e2){k='olderr'}rec('ERR '+e.message.slice(0,60)+k,k!=='oldok',s);continue}
if(!A.g.converged){rec('noconv '+method+o.psi,true);continue}const tg=method+' '+o.psi+(o.init??'')+' '+(wt??'')+(tied?' t':'');
try{const B=fl(O,f,{x,y,z},{...o,...wo});if(B.g.converged)rec('old=new',near(B.v,A.v),[s,tg,B.v,A.v])}catch(e){rec('olderr',true)}
const p=x.map((_,i)=>i).sort(()=>r()-.5);const q=a=>p.map(i=>a[i]);
const T=(name,fn)=>{let B;try{B=fn()}catch(e){rec(name+' ERR '+e.message.slice(0,60),false,[s,tg]);return}if(!B.g.converged){rec(name+' noconv',false,[s,tg]);return}rec(name+(o.init==='lts'||method==='MM'?' LTS/MM':''),near(B.v,A.v),[s,tg,B.v,A.v])};
T('perm',()=>fl(N,f,{x:q(x),y:q(y),z:q(z)},{...o,...(w?{weights:q(w),wtMethod:wt}:{})}));
T('y1e6',()=>fl(N,f,{x,y:y.map(a=>a*1e6),z},{...o,...wo},[1e6,1e6,1e6],1e6));
T('y1e-6',()=>fl(N,f,{x,y:y.map(a=>a*1e-6),z},{...o,...wo},[1e-6,1e-6,1e-6],1e-6));
T('x1e6',()=>fl(N,f,{x:x.map(a=>a*1e6),y,z},{...o,...wo},[1,1e-6,1]));
{const B=fl(N,f,{x:x.map(a=>a+2000),y,z},{...o,...wo});rec('x+2000'+(o.init==='lts'||method==='MM'?' LTS/MM':''),near([B.v[1],B.v[2],B.v[4],B.v[5],B.v[6]],[A.v[1],A.v[2],A.v[4],A.v[5],A.v[6]],1e-3),[s,tg,B.v,A.v])}
{const B=fl(N,f,{x,y:y.map(a=>a+45000),z},{...o,...wo});rec('y+45000'+(o.init==='lts'||method==='MM'?' LTS/MM':''),near([B.v[1],B.v[2],B.v[4],B.v[5],B.v[6]],[A.v[1],A.v[2],A.v[4],A.v[5],A.v[6]],1e-3),[s,tg,B.v,A.v])}
T('w0 row',()=>fl(N,f,{x:[7,...x],y:[-90,...y],z:[0,...z]},{...o,weights:[0,...(w??x.map(()=>1))],wtMethod:wt??'inv'}));
T('missing row',()=>fl(N,f,{x:[null,...x],y:[-90,...y],z:[0,...z]},{...o,...(w?{weights:[1,...w],wtMethod:wt}:{})}));
if(wt==='case'){const e=x.flatMap((_,i)=>Array(w[i]).fill(i));T('case=dup',()=>fl(N,f,{x:e.map(i=>x[i]),y:e.map(i=>y[i]),z:e.map(i=>z[i])},o))}
if(method==='M'&&o.init==='ls'){T('huge outlier in weights-0',()=>fl(N,f,{x:[7,...x],y:[1e9,...y],z:[0,...z]},{...o,weights:[0,...(w??x.map(()=>1))],wtMethod:wt??'inv'}))}
}
console.log(c)
