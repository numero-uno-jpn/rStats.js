const L={old:await import('../lib/old.mjs'),new:await import('../lib/new.mjs')};
const y=Array.from({length:40},(_,t)=>50+t*.5+4*Math.sin(t*Math.PI/2)+Math.sin(t*t));const l=L.new;const q=l.qnorm;
const F={
 meanf:(l,o)=>l.meanf(y,o),naive:(l,o)=>l.naive(y,o),rwf:(l,o)=>l.rwf(y,{...o,drift:true}),snaive:(l,o)=>l.snaive(y,{frequency:4,...o}),ses:(l,o)=>l.ses(y,o),sesS:(l,o)=>l.ses(y,{...o,initial:'simple'}),holt:(l,o)=>l.holt(y,o),holtE:(l,o)=>l.holt(y,{...o,exponential:true}),hw:(l,o)=>l.hw(y,{frequency:4,...o}),hwS:(l,o)=>l.hw(y,{frequency:4,initial:'simple',...o}),
 thetaf:(l,o)=>l.thetaf(y,o),thetaf4:(l,o)=>l.thetaf(y,{frequency:4,...o}),stlf:(l,o)=>l.stlf(y,{frequency:4,...o}),fcY:(l,o)=>l.forecast(y,{frequency:4,...o}),fcY3:(l,o)=>l.forecast(y.slice(0,3),o),
 fcEts:(l,o)=>l.forecast(l.ets(y,{frequency:4}),o),fEts:(l,o)=>l.forecastEts(l.ets(y,{frequency:4}),o),fcAr:(l,o)=>l.forecast(l.forecastArima(y,{order:[0,1,1]}),o),fcAr2:(l,o)=>l.forecast(l.arima(y,{order:[0,1,1]}),o),ffA:(l,o)=>l.forecastFromArima(l.arima(y,{order:[0,1,1]}),o),
 stlm:(l,o)=>l.forecast(l.stlm(y,{frequency:4}),o),stlmA:(l,o)=>l.forecastStlm(l.stlm(y,{frequency:4,method:'arima'}),o),HW:(l,o)=>l.forecast(l.holtWinters(y,{frequency:4}),o),sts:(l,o)=>l.forecast(l.structTS(y,{type:'level'}),o),croston:(l,o)=>l.croston(y,o),
 tslm:(l,o)=>l.forecast(l.tslm(y,{frequency:4}),o),nn:(l,o)=>l.forecast(l.ar(y),o)};
const LV={'0.5':[.5],'0.005':[.005],'.95':[.95],'.8,.95':[.8,.95],'5':[5],'95':[95],'.5,95':[.5,95],'5,.5,95':[5,.5,95],'.005,.5':[.005,.5],'0':[0],'1':[1],'.5,1':[.5,1]};
for(const f in F){const out=[];let refs={};for(const k in LV){const v=LV[k];const pct=v.every(a=>a>0&&a<1)?v.map(a=>a*100):v;for(const w of ['new','old']){try{const r=F[f](L[w],{h:3,level:v});const m=r.mean[1];const up=r.upper[1];const okL=JSON.stringify(r.level)===JSON.stringify(pct);
  // ratio against 95 reference
  const r95=F[f](L[w],{h:3,level:[95]});const wd=up.map(a=>a-m);const e=wd.map((a,i)=>a/(r95.upper[1][0]-r95.mean[1])*q(.975)-q(.5+pct[i]/200));const bad=e.some(a=>!(Math.abs(a)<.2*0.01+1e-9))||up.length!==v.length||!okL;if(bad)out.push(`${w} [${k}] level ${r.level} z ${wd.map((a)=>(a/(r95.upper[1][0]-r95.mean[1])*q(.975)).toFixed(4))} want ${pct.map(p=>q(.5+p/200).toFixed(4))}`)}catch(e){out.push(w+' ['+k+'] '+e.message.slice(0,60))}}}
 console.log(f,out.length?'\n   '+out.join('\n   '):'ok')}
