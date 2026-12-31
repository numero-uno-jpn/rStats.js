const N=await import(process.env.T+"/next.mjs");
let s=272;const u=()=>{s=(s*1664525+1013904223)>>>0;return s/2**32};const z=()=>Math.sqrt(-2*Math.log(1-u()))*Math.cos(6.283185307*u());
let pairs=0,bad=0,nan=0,odd=0,near=0,tk=0;const t0=Date.now();
for(let it=0;Date.now()-t0<40000;it++){
  const k=2+Math.floor(u()*5),r=u()<.3?0:3,sc=10**(Math.floor(u()*13)-6);
  const x=Array.from({length:k},()=>{const n=1+Math.floor(u()*(u()<.2?3:15)),m=z()*3,sd=u()<.05?0:Math.exp(z());return Array.from({length:n},()=>Number((m+sd*z()).toFixed(r))*sc)});
  const cl=[.95,.99,.9,.5][it%4];const R=N.gamesHowellIntervals(x,{confLevel:cl});
  R.pAdj.forEach((p,i)=>{pairs++;const l=R.lwr[i],h=R.upr[i];
    if(Number.isNaN(p)!==Number.isNaN(l)||Number.isNaN(l)!==Number.isNaN(h)){odd++;if(odd<4)console.log("odd",JSON.stringify(x),i,p,l,h,R.df[i]);return}
    if(Number.isNaN(p)){nan++;return}
    if(Math.abs(p-(1-cl))<1e-9){near++;return}
    if((l>0||h<0)!==(p<1-cl)){bad++;if(bad<4)console.log("bad",JSON.stringify(x),cl,i,p,l,h,R.df[i])}});
}
console.log({pairs,bad,odd,nan,near});
