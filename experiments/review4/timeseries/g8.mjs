import * as N from './dbg.mjs';N.setWarningHandler?.(()=>{});
const y=[49.57,49.92,48.98,50.79,NaN,50.35,51.45,51.62,50.94,49.24,NaN,51.15,51.53,51.47,NaN,51.06,50.89,51.69,54.48,53.62,53.77];const q=y.map((_,t)=>(t-10)**2);
globalThis.DBG=1;const f=N.arima(y,{order:[1,0,0],seasonal:{order:[0,1,0],period:4},xreg:[q]});console.log(f.coef,f.loglik,f.code);
