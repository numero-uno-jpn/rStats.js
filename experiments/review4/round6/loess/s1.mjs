import {N,O,rng,nor,direct,dot,kinds} from "./u.mjs";
const r=rng(+process.argv[2]||1),T=Date.now();const st={};
const names=Object.keys(kinds);let c=0;const worst=[];
while(Date.now()-T<50000){const k=names[c++%names.length];const n=[5,8,12,20,30,50,80,120][Math.floor(r()*8)];const x=Array.from({length:n},()=>kinds[k](r));
 if(new Set(x).size<2)continue;const span=[.3,.5,2/3,.75,.75,1,1.5][Math.floor(r()*7)],degree=[0,1,2,2][Math.floor(r()*4)];if(Math.floor(n*span)<2)continue;
 const lo=Math.min(...x),hi=Math.max(...x),sd=(hi-lo);const f=v=>10+5*Math.sin(3*(v-lo)/sd);const y=x.map(v=>f(v)+nor(r));
 let a,b;try{a=N.loess(x,y,{span,degree});b=O.loess(x,y,{span,degree})}catch(e){console.log(k,n,span,degree,e.message);continue}
 const one=x.map(()=>1),q=st[k]??={fits:0,ch:0,maxch:0,worse:0,maxworse:0,gridch:0,gworse:0,gmaxworse:0,wildse:0,maxse:0};q.fits++;
 let ch=0,wo=0;x.forEach((v,i)=>{const d=dot(direct(x,one,v,span,degree).row,y);const e1=Math.abs(a.fitted[i]-d),e0=Math.abs(b.fitted[i]-d);const df=Math.abs(a.fitted[i]-b.fitted[i]);ch=Math.max(ch,df);wo=Math.max(wo,e1-e0)});
 if(ch>1e-8)q.ch++;q.maxch=Math.max(q.maxch,ch);if(wo>1e-6)q.worse++;if(wo>q.maxworse){q.maxworse=wo}
 const g=Array.from({length:60},(_,i)=>lo+(hi-lo)*i/59);const pa=N.predictLoess(a,g,{se:true}),pb=O.predictLoess(b,g,{se:true});let gc=0,gw=0,ms=0;
 g.forEach((v,i)=>{const D=direct(x,one,v,span,degree)??{row:x.map(()=>NaN),full:false,growth:NaN},d=dot(D.row,y);const e1=Math.abs(pa.fit[i]-d),e0=Math.abs(pb.fit[i]-d);if(!Number.isFinite(pa.fit[i])&&Number.isFinite(pb.fit[i]))q.nan=(q.nan??0)+1;if(0)console.log('NaN',k,n,span,degree,v);gc=Math.max(gc,Math.abs(pa.fit[i]-pb.fit[i]));if(D.full&&D.growth<20)gw=Math.max(gw,e1-e0);
  const la=pa.se[i]/pa.residualScale,lb=pb.se[i]/pb.residualScale;const rat=la/Math.max(lb,.3);if(rat>ms){ms=rat;if(rat>4)worst.push({k,n,span,degree,seed:c,v,la,lb,new:pa.fit[i],old:pb.fit[i],truth:f(v),growth:D.growth,full:D.full,x:n<=12?x.join():''})}});
 if(gc>1e-8)q.gridch++;if(gw>1e-6)q.gworse++;q.gmaxworse=Math.max(q.gmaxworse,gw);if(ms>4)q.wildse++;q.maxse=Math.max(q.maxse,ms)}
for(const k in st)for(const j in st[k])st[k][j]=+st[k][j].toPrecision(3);console.table(st);worst.sort((a,b)=>Math.abs(b.new-b.truth)-Math.abs(a.new-a.truth));console.log(JSON.stringify(worst.slice(0,8),null,0).replace(/},/g,'},\n'));
