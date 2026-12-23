import {N,O,M,rng,nor,direct,dot,kinds} from "./u.mjs";
// detail of: observations where new is worse than old; ordinary-data changes; NaN grid
const r=rng(7),T=Date.now();let c=0;const names=Object.keys(kinds);const out={worse:[],ord:[],nan:[]};
while(Date.now()-T<35000){const k=names[c++%names.length];const n=[5,8,12,20,30,50,80,120][Math.floor(r()*8)];const x=Array.from({length:n},()=>kinds[k](r));
 if(new Set(x).size<2)continue;const span=[.3,.5,2/3,.75,.75,1,1.5][Math.floor(r()*7)],degree=[0,1,2,2][Math.floor(r()*4)];if(Math.floor(n*span)<2)continue;
 const lo=Math.min(...x),hi=Math.max(...x);const y=x.map(v=>10+5*Math.sin(3*(v-lo)/(hi-lo))+nor(r));
 const a=N.loess(x,y,{span,degree}),b=O.loess(x,y,{span,degree}),m=M.loess(x,y,{span,degree}),one=x.map(()=>1);
 const xs=n<=20?x.map(v=>+v.toPrecision(5)).join():'';
 x.forEach((v,i)=>{const D=direct(x,one,v,span,degree),d=dot(D.row,y);const e1=Math.abs(a.fitted[i]-d),e0=Math.abs(b.fitted[i]-d);const o={k,n,span,degree,v,new:a.fitted[i],mid:m.fitted[i],old:b.fitted[i],direct:d,growth:D.growth,full:D.full,uniq:new Set(x).size,xs};
  if(e1-e0>1e-6)out.worse.push(o);if(['unif','norm','exp','int10','int30','age','year'].includes(k)&&Math.abs(a.fitted[i]-b.fitted[i])>1e-6&&D.full)out.ord.push(o)});
 const g=Array.from({length:23},(_,i)=>lo+(hi-lo)*i/22);const pa=N.predictLoess(a,g),pb=O.predictLoess(b,g),pm=M.predictLoess(m,g);
 g.forEach((v,i)=>{if(!Number.isFinite(pa.fit[i])&&Number.isFinite(pb.fit[i]))out.nan.push({k,n,span,degree,v,mid:pm.fit[i],old:pb.fit[i],xs})})}
console.log(c);for(const j in out){console.log(j,out[j].length);out[j].sort((p,q)=>p.n-q.n);const s=Math.max(1,Math.floor(out[j].length/9));for(let i=0;i<out[j].length;i+=s)console.log(JSON.stringify(out[j][i]))}
