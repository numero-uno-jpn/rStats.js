import * as O from './or.mjs';
const lib=await import('../lib/'+(process.argv[2]||'new')+'.mjs');
const {arima,predictArima}=lib;
const u=O.rng(5),g=O.gauss(u);let y=[],a=0;for(let i=0;i<40;i++){a+=g();y.push(a+3*(i%4)+ (y.length?0.3*g():0))}
y[7]=NaN;y[20]=NaN;
for(const lv of [0,100,5000,45000]){const x=y.map(v=>v+lv);const f=arima(x,{order:[1,1,1],seasonal:{order:[0,1,1],period:4}});
const S=O.setup(y,1,1,4,5);const {phi,theta}=O.expand(f.coef,[1,1,0,1,4]);const r=O.evalAt(S,phi,theta,y);const p=predictArima(f,5);
console.log(lv,f.coef,f.loglik,r.ll,f.sigma2,r.s2,f.nobs,r.nu,p.pred.map((v,i)=>v-lv-r.pred[i]),p.se.map((v,i)=>v-Math.sqrt(r.s2*r.f[i])))}
