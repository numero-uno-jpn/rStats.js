// first settle vs. scoring: count of data sets where a control-start fit is higher
import * as N from './now.mjs';import {rng,rn} from './own.mjs';N.setWarningHandler?.(()=>{});
const [,,a,b]=process.argv,T0=Date.now();let n=0,sh=0,tm=0;
for(let s=+a;s<+b&&Date.now()-T0<50000;s++){const u=rng(s*17+5),k=4+Math.floor(u()*6),g=[],t=[],st=['GEN','GEN','GEN','HCS','HAR'][s%5];for(let i=0,o=0;i<k;o++){const m=1+Math.floor(u()*3);for(let j=0;j<m&&i<k;j++,i++){g.push('s'+o);t.push(st==='GEN'?Math.round(u()*20)/10:'a'+j)}}
 if(new Set(t).size<2)continue;
 const v=t.map(()=>.01+.15*u()**2),oe={},y=t.map((x,i)=>+(rn(u)*Math.sqrt(v[i])+(oe[g[i]]??=rn(u)*.5)*(st==='GEN'?x:1)).toFixed(3));const o={data:{g,t},random:'~ t | g',struct:st,method:u()<.6?'REML':'ML'};
 try{const q=performance.now(),f=N.rmaMv(y,v,o);tm+=performance.now()-q;n++;const ll=z=>z['fit.stats'][z.method].ll;let B=[-1e9];const nt=f.tau2.length;for(const c of [.1,5,20])for(const r of [-.5,0,.5]){const h=N.rmaMv(y,v,{...o,control:{tau2Init:Array(nt).fill(c),rhoInit:[r]}});if(ll(h)>B[0])B=[ll(h),h.tau2,h.rho,c,r]}
 if(B[0]>ll(f)+1e-5){sh++;console.log(s,st,k,o.method,'short',(B[0]-ll(f)).toFixed(5),B.join(' | '),'now',f.tau2,f.rho)}}catch{}}
console.log('n',n,'short',sh,(tm/n).toFixed(0));
