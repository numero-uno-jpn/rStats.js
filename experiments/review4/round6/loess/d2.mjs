import {N,O,M,rng,nor,direct,dot} from "./u.mjs";
// levels only: max change at observations between new and mid/old, default options, vs direct and vs level mean
const r=rng(5);const T=Date.now();const hit=[];let c=0,ch=0;
const levs={likert:[1,2,3,4,5],dose5:[1,2,4,8,16],dose4:[0,10,50,100],dose6:[0,5,10,25,50,100],two:[0,1],three:[1,2,3],log:[.01,.1,1,10,100]};
while(Date.now()-T<30000){const ks=Object.keys(levs),k=ks[c++%ks.length],L=levs[k];const n=[10,12,20,30,50,80][Math.floor(r()*6)];
 const pr=L.map(()=>r()**2+.02),s=pr.reduce((a,b)=>a+b);const x=Array.from({length:n},()=>{let u=r()*s,i=0;while(i<L.length-1&&(u-=pr[i])>0)i++;return L[i]});if(new Set(x).size<2)continue;
 const y=x.map(v=>+(10+3*Math.sin(L.indexOf(v))+nor(r)).toFixed(2));const deg=[1,2,2][Math.floor(r()*3)];
 const [a,m,o]=[N,M,O].map(q=>q.loess(x,y,{degree:deg}));let w=0,wi=0;x.forEach((v,i)=>{const d=Math.abs(a.fitted[i]-m.fitted[i]);if(d>w){w=d;wi=i}});
 if(w>.05){ch++;const v=x[wi],D=direct(x,x.map(()=>1),v,.75,deg);const g=x.flatMap((q,i)=>q===v?[y[i]]:[]);hit.push({k,n,deg,v,w,new:a.fitted[wi],mid:m.fitted[wi],old:o.fitted[wi],direct:dot(D.row,y),full:D.full,mean:g.reduce((a,b)=>a+b)/g.length,tab:L.map(l=>x.filter(q=>q===l).length).join('/'),enp:[a.enp,m.enp,o.enp]})}}
console.log(c,ch);hit.sort((a,b)=>b.w-a.w);for(let i=0;i<hit.length;i+=Math.ceil(hit.length/14))console.log(JSON.stringify(hit[i]));
