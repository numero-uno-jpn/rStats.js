import * as O from './or.mjs';
const L={old:await import('../lib/old.mjs'),new:await import('../lib/new.mjs')};
const u=O.rng(77),g=O.gauss(u);const n=72;
const mk=(d,D,s)=>{const dl=O.deltaOf(d,D,s),nd=dl.length;const y=[];for(let t=0;t<n;t++){let v=t<nd?3*g():g();if(t>=nd)for(let k=0;k<nd;k++)v+=dl[k]*y[t-k-1];y.push(v)}return y};
const day=[];{let a=0;for(let t=0;t<n;t++){a+=28+Math.floor(u()*4);day.push(a)}}
const X={
 date45000:[day.map(v=>v+45000)],'date+date2':[day.map(v=>v+45000),day.map(v=>(v+45000)**2)],'date,2,3':[1,2,3].map(p=>day.map(v=>(v+45000)**p)),
 unixsec:[day.map(v=>1.7e9+86400*v)],unixms:[day.map(v=>1.7e12+864e5*v)],'unixsec,sq':[1,2].map(p=>day.map(v=>(1.7e9+86400*v)**p)),
 dummies11:Array.from({length:11},(_,k)=>day.map((_,t)=>+(t%12===k))),dummies12:Array.from({length:12},(_,k)=>day.map((_,t)=>+(t%12===k))),
 fourier5:[1,2,3,4,5].flatMap(k=>[day.map((_,t)=>Math.sin(2*Math.PI*k*(t+1)/12)),day.map((_,t)=>Math.cos(2*Math.PI*k*(t+1)/12))]),
 trend:[day.map((_,t)=>t+1)],quad:[day.map((_,t)=>(t+1)**2)],year:[day.map((_,t)=>2000+Math.floor(t/12))],year2:[day.map((_,t)=>2000+t/12),day.map((_,t)=>(2000+t/12)**2)],
 price:[day.map(()=>1e8+g())],tiny:[day.map(()=>1e6+1e-4*g())]};
const cen={date45000:['shift',[day]],'date+date2':['shift',[day,day.map(v=>v*v)]],'date,2,3':['shift',[1,2,3].map(p=>day.map(v=>(v/1000)**p))],unixsec:['',[day]],unixms:['',[day]],'unixsec,sq':['',[day,day.map(v=>v*v)]],year2:['',[day.map((_,t)=>t),day.map((_,t)=>t*t)]]};
for(const[d,D,s]of[[0,0,1],[1,0,1],[2,0,1],[0,1,12],[1,1,12]]){const y=mk(d,D,s);for(const gap of[0,1]){const z=y.map((v,t)=>gap&&[5,30,31,50].includes(t)?NaN:v);for(const nm in X){const o={order:[1,d,0],seasonal:{order:[0,D,0],period:s}};const f=(k,x)=>{try{const r=L[k].arima(z,{...o,xreg:x});return r.loglik.toFixed(4)+(r.warnings.length?' W:'+r.warnings.join().slice(0,60):'')}catch(e){return 'E:'+e.message.slice(0,70)}};
 const a=f('new',X[nm]),b=cen[nm]?f('new',cen[nm][1]):'';if(a!==b)console.log(d,D,s,'gap'+gap,nm,'| new',a,'| centred',b,'| old',f('old',X[nm]))}}}
