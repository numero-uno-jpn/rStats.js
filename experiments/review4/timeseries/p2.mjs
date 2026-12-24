import{N,O,U,G,T,f6,seed,ad}from'./h.mjs';
seed(52);const lim=Date.now()+40000;let R={},shown=0;
while(Date.now()<lim){const n=15+Math.floor(U()*30);const tied=U()<.5;const x=Array.from({length:n},()=>+(U()*10).toFixed(tied?0:2)),y=x.map(v=>+(Math.sin(v)+.3*G()).toFixed(2));if(U()<.5)y[4]=30;
 for(const degree of[1,2])for(const span of[.3,.4,.5,.75]){const o={span,degree,family:'symmetric'};const k=degree+'/'+span+(tied?' tied':'')+(y[4]==30?' out':'');R[k]??=[0,0,0,0];R[k][0]++;const a=T(()=>N.loess(x,y,o)),b=T(()=>N.loess(x,y.map(v=>v+2000),o)),c=T(()=>O.loess(x,y,o)),d=T(()=>O.loess(x,y.map(v=>v+2000),o));if(a.err||b.err)continue;const e=ad(b.fitted.map(v=>v-2000),a.fitted),e0=ad(d.fitted.map(v=>v-2000),c.fitted);if(e>1e-3)R[k][1]++;if(e0>1e-3)R[k][2]++;
 if(e>1e-3&&!(e0>1e-3)){R[k][3]++;if(shown++<4){const w=b.fitted.map((v,i)=>[i,Math.abs(v-2000-a.fitted[i])]).sort((p,q)=>q[1]-p[1])[0][0];console.log(JSON.stringify({o,x,y,at:w}),f6([a.fitted[w],b.fitted[w]-2000,c.fitted[w],d.fitted[w]-2000]),b.warnings)}}
 else if(e>1e-3&&shown++<4)console.log('both',k,e,e0)}}
console.log(R)
