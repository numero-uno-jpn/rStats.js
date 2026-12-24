import{N,O,U,G,T,f6,seed}from'./h.mjs';import{brute}from'./a1.mjs';
seed(31);const lim=Date.now()+50000;let S={},ex=0;
while(Date.now()<lim){const s=[4,12][Math.floor(U()*2)],n=s*4+Math.floor(U()*s*2);let l=0;const L=[0,2000,5000,45000][Math.floor(U()*4)];const y=Array.from({length:n},(_,t)=>{l+=.4*G()+.1;return +(L+l+5*Math.sin(t*2*Math.PI/s)+G()).toFixed(2)});if(U()<.3)y[Math.floor(U()*n)]=NaN;
 const ords=[[[0,1,1],[0,1,1]],[[2,1,1],[0,1,1]],[[0,1,2],[1,0,1]],[[1,1,1],[1,1,1]]];const [a,b]=ords[Math.floor(U()*4)];const o={order:a,seasonal:{order:b,period:s}};const k=a+'|'+b;S[k]??={n:0,err:0,olderr:0,worse:0,better:0};const q=S[k];q.n++;
 const f=T(()=>N.arima(y,o)),g=T(()=>O.arima(y,o)),f0=T(()=>N.arima(y.map(v=>v-L),o));if(f.err){q.err++;q.m=f.err}if(g.err){q.olderr++;q.om=g.err}if(!f.err&&!g.err&&L<45000){if(f.loglik<g.loglik-.02)q.worse++;if(f.loglik>g.loglik+.02)q.better++}
 if(!f.err&&!f0.err&&L){const d=f0.loglik-f.loglik;q.lev??=[0,0];q.lev[0]++;if(d>.3){q.lev[1]++;if(ex++<6)console.log(k,s,n,L,f6([f.loglik,f0.loglik,f.coef,f0.coef]),f.warnings)}}
}
console.log(S);
