import{N,O,U,G,T,f6,seed}from'./h.mjs';
const y=[49.57,49.92,48.98,50.79,null,50.35,51.45,51.62,50.94,49.24,null,51.15,51.53,51.47,null,51.06,50.89,51.69,54.48,53.62,53.77];
seed(1);const noise=y.map(()=>G());const step=y.map((_,t)=>+(t>=18)),q=y.map((_,t)=>(t-10)**2),filled=y.map((v,i)=>v??50+i*.15);
const go=(nm,y,X,ord=[1,0,0],s=[0,1,0])=>{const f=T(()=>N.arima(y,{order:ord,seasonal:{order:s,period:4},xreg:X}));console.log(nm,f.err??f6([f.coef,f.varCoef.map((r,i)=>Math.sqrt(r[i])),f.loglik,f.sigma2,f.code]))};
go('all',y,[q,step,noise]);go('no step',y,[q,noise]);go('no q',y,[step,noise]);go('only step',y,[step]);go('only noise',y,[noise]);go('none',y,[]);go('all filled',filled,[q,step,noise]);go('only noise 000',y,[noise],[0,0,0]);
go('NaN not null',y.map(v=>v??NaN),[noise]);
for(const k of[4,10,14]){go('filled but '+k,filled.map((v,i)=>i==k?null:v),[q,step,noise]);}
go('two miss 10,14',filled.map((v,i)=>i==10||i==14?null:v),[q,step,noise]);go('two miss 10,14 noise',filled.map((v,i)=>i==10||i==14?null:v),[noise]);go('4,10',filled.map((v,i)=>i==10||i==4?null:v),[noise]);
console.log('----');
const ev=(X,fx,k)=>{const f=T(()=>N.arima(y,{order:[1,0,0],seasonal:{order:[0,1,0],period:4},xreg:X,fixed:fx,transformPars:false,method:'ML',...(k||{})}));return f.err??f6([f.coef,f.loglik,f.sigma2])};
console.log(ev([q,noise],[.65,0,.167]),ev([q,noise],[.65,-.005,.167]),ev([q,noise],[.65,.005,.167]),ev([q,noise],[.65,.04,.167]));
console.log('free q only',ev([q,noise],[.65,NaN,.167]),ev([q],[NaN,0]),ev([q],[NaN,.01]),ev([q],[NaN,-.01]));
for(const L of[-1e-3,-1e-4,0,1e-4,1e-3])process.stdout.write(L+' '+ev([q,noise],[.65,L,.167])+'\n');
go('only q',y,[q]);go('only q+const',y,[q.map(v=>v+1000)]);go('q t-shift',y,[y.map((_,t)=>t*t)]);go('linear t',y,[y.map((_,t)=>t)]);go('linear t 000',y,[y.map((_,t)=>t)],[0,0,0]);go('linear filled',filled,[y.map((_,t)=>t)]);
console.log('++++');
const f9=(o2)=>{const f=T(()=>N.arima(y,{order:[1,0,0],seasonal:{order:[0,1,0],period:4},xreg:[q,step,noise],...o2}));return f.err??f6([f.coef,f.loglik,f.sigma2,f.code])};
console.log(f9({}),f9({init:[.34,-.0134,3.4,.195]}),f9({method:'ML',init:[.34,-.0134,3.4,.195]}),f9({init:[0,0,0,0]}),f9({transformPars:false}));
const eva=(fx)=>f9({fixed:fx,transformPars:false,method:'ML'});
console.log(eva([.34,-.0134,3.4,.195]),eva([.808,.0453,.0053,-.018]),eva([.34,0,2.7,.16]),eva([.6,.02,1.5,.1]));
for(const m of[[4,10],[4,14],[10,14],[4,10,14],[5,10,14],[8,10,14],[3,10,14],[0,10,14],[4,11,15],[6,10,14],[12,10,14]]){const yy=filled.map((v,i)=>m.includes(i)?NaN:v);const a=N.arima(yy,{order:[1,0,0],seasonal:{order:[0,1,0],period:4},xreg:[q,noise]}),b=N.arima(yy,{order:[1,0,0],seasonal:{order:[0,1,0],period:4},xreg:[noise]});console.log(m,f6([a.loglik,b.loglik,a.code]),a.warnings)}
