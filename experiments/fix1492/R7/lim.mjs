// the profile of gb where the scale of group b goes to 0: b follows a binary cloglog of its own, a has the threshold gb and no slope
import{make}from"./gen.mjs";
for(const[s,h,b0]of[[16100210,300,-1.5874216],[16200102,80,-1.6413727],[16200126,80,-3.2951524]]){const q=make(s,12,h,"scale","cloglog"),{x,g,y}=q.d,k=y.map(v=>+v[1]);const lF=t=>Math.log(-Math.expm1(-Math.exp(t))),lG=t=>-Math.exp(t);
 const cats=[...new Set(k.filter((_,i)=>g[i]=="b"))].sort();let best=[1e9];
 // b: two parameters by a refined grid
 const fb=(u,v)=>k.reduce((a,c,i)=>g[i]!="b"?a:a-(c==cats[0]?lF(u-v*x[i]):lG(u-v*x[i])),0);let u=0,v=0,w=4;for(let r=0;r<60;r++){let B=[fb(u,v),u,v];for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){const f=fb(u+i*w/4,v+j*w/4);if(f<B[0])B=[f,u+i*w/4,v+j*w/4]}[,u,v]=B;w*=.7}
 const na=[0,1,2].map(c=>k.filter((c2,i)=>g[i]=="a"&&c2==c).length);const low=cats[0]==0;
 const st=b=>{const p1=-Math.expm1(-Math.exp(b));let f; if(low){const r=1-p1;f=-(na[0]*Math.log(p1)+na[1]*Math.log(r*na[1]/(na[1]+na[2]))+na[2]*Math.log(r*na[2]/(na[1]+na[2])))}else{f=-(na[2]*Math.log(1-p1)+na[0]*Math.log(p1*na[0]/(na[0]+na[1]))+na[1]*Math.log(p1*na[1]/(na[0]+na[1])))}return 2*(f+fb(u,v)+q.A.logLik)};
 let[a,c]=[b0-2,b0+1];console.log(s,"b has",cats.join(),"a",na.join(),"statistic at the limit",st(b0).toFixed(6));}
