import {makeCase} from "../../../../../../../rstats-fuzz/src/cases.mjs";import * as N from "../../../../../../../rstats-fuzz/lib/now.mjs"; import * as O from "../../../../../../../rstats-fuzz/lib/released.mjs"; for(const L of [N,O])L.setWarningHandler?.(()=>{});
for(const s of [462,1371,2347,2441,2530,2775,2892,3412,3739]){const c=makeCase("arima",s),y=c.frames.d.y.filter(v=>v!==null),a=c.args,miss=y.length!==c.frames.d.y.length;
 // exact AR(1) likelihood in delta = 1 - phi, sigma2 profiled out; y_t - phi y_{t-1} = (y_t - y_{t-1}) + delta y_{t-1}
 const n=y.length,S=d=>{let q=d*(2-d)*y[0]**2;for(let t=1;t<n;t++)q+=((y[t]-y[t-1])+d*y[t-1])**2;return q},L=d=>{const s2=S(d)/n;return -n/2*(Math.log(2*Math.PI*s2)+1)+.5*Math.log(d*(2-d))};
 let b=-Infinity,bd;for(let k=-40;k<0.3;k+=.001){const d=10**k,v=L(d);if(v>b){b=v;bd=d}}
 const f=m=>{const r=m.arima(c.frames.d.y,{order:a.order,method:a.method,includeMean:false});return [r.loglik,1-r.coef[0],"exact at it",L(1-r.coef[0]),r.sigma2,JSON.stringify(r.warnings)].join(" ")};
 console.log(s,"n",n,miss?"MISSING":"",a.method,"y1",y[0],"exact max",b,"at delta",bd,"\n   now",f(N),"\n   old",f(O))}
