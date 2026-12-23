import * as O from './or.mjs';
const L={old:await import('../lib/old.mjs'),mid:await import('../lib/mid.mjs'),new:await import('../lib/new.mjs')};
const g=O.gauss(O.rng(3));const w=Array.from({length:80},g);
for(const d of[0,1,2])for(const D of[0,1,2])for(const s of[2,3,4,6,7,12]){if(d+D===0||(D===0&&s>2))continue;const dl=O.deltaOf(d,D,s),nd=dl.length;const y=[];for(let t=0;t<70;t++){let v=t<nd?w[t]:w[t];if(t>=nd)for(let k=0;k<nd;k++)v+=dl[k]*y[t-k-1];y.push(v)}
 const r=[70-nd];for(const k in L)for(const lv of[0,20000]){try{const f=L[k].arima(y.map(v=>v+lv),{order:[0,d,0],seasonal:{order:[0,D,0],period:s}});r.push(k+lv+': '+f.nobs+' '+f.sigma2.toPrecision(6)+' '+f.loglik.toFixed(3))}catch(e){r.push(k+e.message)}}
 const ss=w.slice(nd,70).reduce((a,v)=>a+v*v,0)/(70-nd);r.push('true '+ss.toPrecision(6)+' '+(-(70-nd)/2*(Math.log(2*Math.PI*ss)+1)).toFixed(3));if(new Set(r.slice(1).map(v=>v.split(' ')[1])).size>1||!r[1].includes(' '+(70-nd)+' '))console.log(d,D,s,r.join(' | '))}
