import{N,O,U,G,T,f6,seed,ad}from'./h.mjs';
seed(52);let shown=0,H=[0,0,0,0];
for(let i=0;i<400;i++){const n=30;const x=Array.from({length:n},()=>Math.floor(U()*11)),y=x.map(v=>+(Math.sin(v)+.3*G()).toFixed(2));y[4]=30;const o={span:.5,degree:2,family:'symmetric'};const a=N.loess(x,y,o),b=N.loess(x,y.map(v=>v+2000),o),d=O.loess(x,y.map(v=>v+2000),o);const m=ad(b.fitted.map(v=>v-2000),a.fitted),j=b.fitted.map((v,i)=>i==4?0:Math.abs(v-2000-y[i])),mj=Math.max(...j);H[0]++;if(m>.1)H[1]++;if(mj>5)H[2]++;if(d.fitted.some((v,i)=>i!=4&&Math.abs(v-2000-y[i])>5))H[3]++;if((m>.1)&&shown++<2){const w=j.indexOf(mj);console.log(JSON.stringify({x,y}),'x',x[w],'y+2000 =',y[w]+2000,'fit',b.fitted[w],'old',d.fitted[w],'fit of y',a.fitted[w],'maxdiff',m,b.warnings,a.warnings)}}
console.log(H);
