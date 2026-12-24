import{N,O,U,G,T,f6,seed}from'./h.mjs';
const run=(nm,y,o,t)=>{for(const[k,L]of[['new',N],['old',O]]){const r=T(()=>{const f=L.autoArima(y,o);const c=L.forecastFromArima(f,{h:4});return{arma:f.arma,nm:f.coefNames,co:f6(f.coef),s2:f6(f.sigma2),mean:f6(c.mean)}});console.log(nm,k,JSON.stringify(r),t?'true '+f6(t):'')}};
const s=[3,5,1,8];const g=t=>s[t%4]+.5*t;const tr=[20,21,22,23].map(g);
run('no NaN',Array.from({length:20},(_,t)=>g(t)),{frequency:4},tr);
for(const k of[0,2,9,19])run('NaN at '+k,Array.from({length:20},(_,t)=>t==k?NaN:g(t)),{frequency:4},tr);
const m=Array.from({length:36},(_,t)=>[10,12,15,20,25,30,33,32,27,20,14,11][t%12]+2*Math.floor(t/12));
run('monthly +2/yr',m,{frequency:12},m.slice(24,28).map(v=>v+2));run('monthly NaN',m.map((v,i)=>i==17?NaN:v),{frequency:12},m.slice(24,28).map(v=>v+2));
run('monthly no trend NaN',m.map((v,i)=>i==17?NaN:v-2*Math.floor(i/12)),{frequency:12});
