import{N,U,G,f6,seed}from'./h.mjs';
// naKalman seasonal/trend: quality vs truth and start leading missing
for(const s of[1,2,3]){seed(s);const t=Array.from({length:40},(_,t)=>100+.5*t+8*Math.sin(t*Math.PI/2)+G()*.5);const x=t.map((v,i)=>i<2||i==17||i==18||i>37?NaN:v);const r=N.naKalman(x,{frequency:4});console.log(f6([0,1,17,18,38,39].map(i=>r[i])),f6([0,1,17,18,38,39].map(i=>t[i])));}
