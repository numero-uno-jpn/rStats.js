import{N,O,U,G,T,f6,seed,ad,rd}from'./h.mjs';
seed(61);
for(let i=0;i<30;i++){const n=30;const y=Array.from({length:n},()=>50+G()),f=y.map(v=>v+G()*.7);for(let k=0;k<4;k++)f[Math.floor(U()*n)]=NaN;const a=N.accuracy({y,fitted:f});const e=y.map((v,i)=>v-f[i]);const r=N.acf(e,{naAction:'pass'});const v=r.acf[1]??r.acf;if(Math.abs(a.training.ACF1-v)>1e-10){console.log('ACF1',a.training.ACF1,v);break}}
// thetaf additive: near-zero threshold
const s=Array.from({length:40},(_,t)=>12+.1*t+8*Math.sin(t*Math.PI/2)+G());for(const Q of[N,O]){for(const L of[0,-3,-4.5,-6,-12,-30]){const z=s.map(v=>v+L);const r=Q.thetaf(z,{frequency:4,h:4});console.log(Q===N?'new':'old',L,Math.min(...z).toFixed(2),f6([r.mean.map(v=>v-L),r.lower.map(v=>v[1]-L),r.upper.map(v=>v[1]-L)]))}}
// HW multiplicative 1-step interval = residual sd
const m=Array.from({length:60},(_,t)=>(100+t)*(1+.3*Math.sin(t*Math.PI/6))*(1+.03*G()));const h=N.holtWinters(m,{frequency:12,seasonal:'multiplicative'}),p=N.predictHoltWinters(h,{nAhead:13,predictionInterval:true});const res=m.slice(h.start).map((v,i)=>v-h.fitted[i]);const mu=res.reduce((a,b)=>a+b)/res.length;const sd=Math.sqrt(res.reduce((a,b)=>a+(b-mu)**2,0)/(res.length-1));console.log('HW',(p.upr[0]-p.fit[0])/1.959964/sd);
// new errors
const y=s;const tests={
 'forecast h 2.5':L=>L.forecast(y,{h:2.5}).mean.length,'ar forecast':L=>L.forecast(L.ar(y),{h:3}).mean.length,'arima frac freq xreg none':L=>L.arima(y,{order:[1,0,0],seasonal:{order:[1,0,0],period:4.35}}).arma,
 'auto 52.18':L=>L.autoArima(y,{frequency:7.02,maxP:1,maxQ:1}).arma,'forecast auto frac':L=>L.forecastFromArima(L.autoArima(y,{frequency:6.09,maxP:1,maxQ:1})).mean.length,'forecastArima frac':L=>{const f=L.forecastArima(y,{order:[0,1,1],seasonal:[1,0,0],frequency:4.35});return [f.arma,L.forecastFromArima(f).mean.length]},
 'arima0 frac':L=>L.predictArima(L.arima0(y,{order:[0,1,1],seasonal:[0,1,1],frequency:4.35}),2).pred,'ets damped ANN':L=>L.ets(y,{model:'ANN',damped:true}).method,'ets damped short':L=>L.ets([1,3,2,5],{damped:true}).method,'forecast m 52.18':L=>L.forecast(Array.from({length:120},(_,t)=>50+5*Math.sin(t/8.3)+G()),{frequency:52.18,h:2}).mean,
 'stlm lambda neg':L=>L.stlm(y.map(v=>v-20),{frequency:4,lambda:.5}).warnings,'ets lambda -1 negative':L=>L.ets(y.map(v=>v-5),{lambda:-1}).warnings,'predictArima no reg newx []':L=>L.predictArima(L.arima(y,{order:[1,0,0]}),2,{newxreg:[]}).pred,'one missing hw':L=>L.hw(y.map((v,i)=>i==2?NaN:v),{frequency:4,initial:'simple',h:2}).mean,
 'ar mle 14':L=>L.ar(y,{method:'mle',orderMax:14,aic:false}).order,'white':L=>L.whiteTest(y,{seed:1}).pValue,'whiteF':L=>L.whiteTest(y,{seed:1,type:'F'}).parameter,'teras F':L=>[L.terasvirtaTest(y,{type:'F'}).parameter,L.terasvirtaTest(y,{type:'F'}).pValue],'adf short':L=>L.adfTest([1,3,2,5,4,6,5,8]).statistic,'findfreq':L=>[1,10,1e200,1e-200].map(c=>L.findfrequency(Array.from({length:60},(_,t)=>c*12*Math.sin(t*Math.PI/6)))),
 'naKalman 2 obs':L=>L.naKalman([1,NaN,2]),'monthdays':L=>L.monthdays({startYear:2024,startPeriod:-1,n:4}),'fourier n frac':L=>L.fourier({frequency:4,K:1,n:10,h:2}).columns,'bizdays 2018-12':L=>L.bizdays({startYear:2018,startPeriod:12,n:3}),'autoArima short':L=>L.autoArima([1,3,2,NaN,5,4]).arma,'auto xreg missing':L=>L.autoArima(y,{xreg:[y.map((v,i)=>i==4?NaN:G())]}).arma};
for(const k in tests)console.log(k,'| new',JSON.stringify(T(()=>tests[k](N))),'| old',JSON.stringify(T(()=>tests[k](O))));
// convolution etc typed
console.log(N.mvfft([new Float64Array([1,2,3])]),N.kalmanForecast(2,N.makeArima([.5],[],[])));
