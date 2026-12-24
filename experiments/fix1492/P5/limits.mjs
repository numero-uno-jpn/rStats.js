// rank limits: on tied data against the definition (brute force), for origins and orders of the rows; without ties against the old ones
// node limits.mjs <new bundle> <old bundle> [seconds] [first seed]
import{rng,norm}from'../../review4/robustreg/lib.mjs';import{rankLimits}from'../../review4/robustreg/rank.mjs';
const[N,O]=[await import(process.argv[2]),await import(process.argv[3])],secs=+(process.argv[4]??25);
const T0=Date.now(),c={},eg={};const inf=v=>!isFinite(v)||Math.abs(v)>1e300?Math.sign(v)*Infinity:v,eq=(a,b,t=1e-6)=>a===b||Math.abs(a-b)<t*(1+Math.abs(b));
const count=(k,e)=>{c[k]=(c[k]??0)+1;if(e&&!/(: ok|same)$/.test(k)&&!eg[k])eg[k]=e};let sets=0;
for(let s=+(process.argv[5]??1);Date.now()-T0<secs*1000;s++){sets++;const r=rng(s*104729),two=r()<.5,n=6+Math.floor(r()*(two?6:9)),tied=r()<.8,v=()=>tied?Math.floor(r()*4):norm(r);
const x=Array.from({length:n},v),z=x.map(()=>r()<.5?Math.floor(r()*2):v()),y=x.map(a=>a+v()),tau=[.25,.5,.75,.2713,.5123,.7411][s%6],level=[.9,.8,.95][Math.floor(r()*3)],w=r()<.25?x.map(()=>1+Math.floor(r()*2)):null;
const f=two?'y~x+z':'y~x',W=w??y.map(()=>1),e={f,x,y,z,w,tau,level};
const go=(L,sh,p)=>{const q=u=>p.map(i=>u[i]);const g=L.rq(f,{x:q(x).map(u=>u+sh),y:q(y),z:q(z)},{tau,...(w?{weights:q(w)}:{})});return{b:Object.values(g.coefficients),l:L.rqSummary(g,{se:'rank',level}).coefficients.map(t=>[inf(t.lower),inf(t.upper)])}};
const id=x.map((_,i)=>i);let a;try{a=go(N,0,id)}catch(q){count('new at 0: '+q.message.slice(0,60),/singular/.test(q.message)?undefined:e);continue}
let o;try{o=go(O,0,id)}catch(q){o=undefined}
if(tied){const crit=N.qt((1+level)/2,n-a.b.length),X=x.map((u,i)=>(two?[1,u,z[i]]:[1,u]).map(t=>t*W[i]));a.b.forEach((b,j)=>{const m=rankLimits(X,y.map((t,i)=>t*W[i]),j,tau,crit,b);[0,1].forEach(k=>{const good=eq(a.l[j][k],m[k]);count('tied, definition: '+(good?'ok':'WRONG'),{...e,j,k,new:a.l[j][k],def:m[k],b:a.b});if(o)count('   old: '+(eq(o.l[j][k],m[k])?'ok':'wrong'))})});if(!o)count('   old: error')}
else if(o)count('untied: '+(JSON.stringify(a)===JSON.stringify(o)?'same bits':a.l.every((u,j)=>[0,1].every(k=>eq(u[k],o.l[j][k],1e-9)))?'same':'CHANGED'),{...e,a,o});
const perm=[...id];for(let i=n-1;i>0;i--){const j=Math.floor(r()*(i+1));[perm[i],perm[j]]=[perm[j],perm[i]]}
for(const[nm,sh]of[['order',0],['+2000',2000],['+45000',45000],['+2.46e6',2.46e6]]){for(const[l,L]of[['new',N],['old',O]]){const base=l==='new'?a:o;if(!base)continue;let k;try{const b=go(L,sh,perm);k=!a.b.slice(1).every((u,j)=>eq(b.b[j+1],u))?'other vertex':b.l.slice(1).every((u,j)=>[0,1].every(m=>eq(u[m],base.l[j+1][m],1e-5)))&&(sh||[0,1].every(m=>eq(b.l[0][m],base.l[0][m],1e-5)))?'ok':'DIFFERENT'}catch(q){k='error '+q.message.slice(0,50)}count((l==='old'?'   old ':'')+(tied?'tied ':'untied ')+nm+': '+k,{...e,perm})}}}
console.log(sets,'sets');for(const k of Object.keys(c).sort())console.log(k,c[k]);for(const k in eg)if(!/old/.test(k))console.log(k,JSON.stringify(eg[k]).slice(0,700));
