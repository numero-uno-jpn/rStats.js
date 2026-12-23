import{N,O,U,G,T,rd,f6,seed}from'./h.mjs';
seed(+process.argv[2]);const lim=Date.now()+50000;const cnt={},bad={};
const F={// name:[fn(L,y,m,xr), shiftOK]
 fcArima:[(L,y,m,x)=>{const f=L.forecastArima(y,{order:[1,1,0],seasonal:m>1?[0,1,0]:[0,0,0],frequency:m,...(x?{xreg:[x.slice(0,y.length)]}:{})});return L.forecastFromArima(f,{h:5,...(x?{xreg:[x.slice(y.length)]}:{})})},1],
 fcDrift:[(L,y,m,x)=>{const f=L.forecastArima(y,{order:[0,1,1],includeDrift:true,...(x?{xreg:[x.slice(0,y.length)]}:{})});return L.forecastFromArima(f,{h:5,...(x?{xreg:[x.slice(y.length)]}:{})})},1],
 auto:[(L,y,m,x)=>{const f=L.autoArima(y,{frequency:m,maxP:2,maxQ:2,maxSeasonalP:1,maxSeasonalQ:1,...(x?{xreg:[x.slice(0,y.length)]}:{})});const r=L.forecastFromArima(f,{h:5,...(x?{xreg:[x.slice(y.length)]}:{})});r.ord=JSON.stringify(f.arma)+f.coefNames;return r},1],
 rwf:[(L,y,m)=>L.rwf(y,{drift:true,h:5,lag:m}),1],snaive:[(L,y,m)=>L.snaive(y,{frequency:m,h:5}),1],meanf:[(L,y)=>L.meanf(y,{h:5}),1],
 ses:[(L,y)=>L.ses(y,{h:5}),1],sesS:[(L,y)=>L.ses(y,{h:5,initial:'simple'}),1],holtS:[(L,y)=>L.holt(y,{h:5,initial:'simple'}),1],holt:[(L,y)=>L.holt(y,{h:5}),1],holtD:[(L,y)=>L.holt(y,{h:5,damped:true}),1],
 hwS:[(L,y,m)=>L.hw(y,{h:5,initial:'simple',frequency:m}),1],hw:[(L,y,m)=>L.hw(y,{h:5,frequency:m}),1],hwM:[(L,y,m)=>L.hw(y.map(v=>v===""?v:v===null?v:v+60),{h:5,frequency:m,seasonal:'multiplicative',initial:'simple'}),0],
 theta1:[(L,y)=>L.thetaf(y,{h:5}),1],thetaS:[(L,y,m)=>L.thetaf(y.map(v=>v===""||v===null?v:v+30),{h:5,frequency:m}),0],thetaN:[(L,y,m)=>L.thetaf(y,{h:5,frequency:m}),2],
 ets:[(L,y,m)=>{const f=L.ets(y,{frequency:m,additiveOnly:true});const r=L.forecastEts(f,{h:5});r.ord=f.method;return r},1],etsD:[(L,y,m)=>{const f=L.ets(y,{frequency:m,damped:true,additiveOnly:true});const r=L.forecastEts(f,{h:5});r.ord=f.method;return r},1],
 stlf:[(L,y,m)=>L.stlf(y,{h:5,frequency:m}),1],stlm:[(L,y,m)=>L.forecastStlm(L.stlm(y,{frequency:m}),{h:5}),1],
 HW:[(L,y,m)=>{const r=L.predictHoltWinters(L.holtWinters(y,{frequency:m}),{nAhead:5,predictionInterval:true});return{mean:r.fit,lower:r.lwr.map(v=>[v]),upper:r.upr.map(v=>[v])}},1],
 ar:[(L,y)=>{const r=L.predictAr(L.ar(y),5);return{mean:r.pred,lower:r.pred.map((v,i)=>[v-r.se[i]]),upper:r.pred.map((v,i)=>[v+r.se[i]])}},1],
 arima0:[(L,y,m)=>{const f=L.arima0(y,{order:[0,1,1],seasonal:m>1?[0,1,0]:[0,0,0],frequency:m});const r=L.predictArima(f,5);return{mean:r.pred,lower:r.pred.map((v,i)=>[v-r.se[i]]),upper:r.pred.map((v,i)=>[v+r.se[i]])}},1],
 naK:[(L,y,m)=>{const r=L.naKalman(y,{frequency:m});return{mean:r,lower:[],upper:[]}},1]};
const only=process.argv[3]?.split(',');
while(Date.now()<lim)for(const k of Object.keys(F)){if(only&&!only.includes(k))continue;if(Date.now()>lim)break;
 const m=/hw|S$|stl|HW|thetaN|snaive/.test(k)&&!/ses|holt/.test(k)?4:U()<.5?1:4;const n=16+Math.floor(U()*24);let l=0;const y=Array.from({length:n},(_,t)=>{l+=G()*.5+.1;return l+(m>1?4*Math.sin(t*Math.PI/2+.3):0)+G()});
 const x=U()<.4&&/fc|auto/.test(k)?Array.from({length:n+5},(_,t)=>45000+30*t+Math.floor(U()*9)):null;
 const na=k==='naK'||(U()<.3&&!/^(HW|ar|hwS|thetaS|thetaN)$/.test(k));if(na)for(let i=0;i<n;i++)if(U()<.12)y[i]=NaN;
 const [fn,sh]=F[k];const base=T(()=>fn(N,y,m,x)),old=T(()=>fn(O,y,m,x));cnt[k]=(cnt[k]||0)+1;
 const say=(w,...a)=>{const q=k+':'+w;bad[q]=(bad[q]||0)+1;if(bad[q]<=(+process.argv[4]||1)&&w!=="OLDDIFF")console.log(q,'m',m,'n',n,'na',na,'x',!!x,...a)};
 if(base.err){if(!old.err)say('NEWERR',base.err);else say('err',base.err);continue}
 const cmp=(r,c,L)=>{if(r.err)return r.err;const w=Math.max(...base.mean.map(Math.abs),...base.mean.map((_,i)=>base.upper[i]?base.upper[i][0]-base.lower[i][0]:0));let d=0;const g=(a,b)=>{const e=Number.isNaN(a)&&Number.isNaN(b)?0:Math.abs((b-L)/c-a)/w;d=Math.max(d,Number.isNaN(e)?Infinity:e)};base.mean.forEach((v,i)=>g(v,r.mean[i]));base.upper.forEach((v,i)=>v.forEach((q,j)=>{g(q,r.upper[i][j]);g(base.lower[i][j],r.lower[i][j])}));return d};
 const chk=(nm,r,c,L,tol=2e-3)=>{const d=cmp(r,c,L);if(typeof d=='string')say(nm+'ERR',d);else if(!(d<tol))say(nm,d.toPrecision(3),r.ord??'',base.ord??'',f6([base.mean[0],...(base.upper[0]??[]),base.mean[4]]),f6([r.mean[0],...(r.upper[0]??[]),r.mean[4]].map(v=>(v-L)/c)))};
 for(const c of[1e-6,1e6])chk('scale'+c,T(()=>fn(N,k==='hwM'?y.map(v=>v*c+60*c-60):k==='thetaS'?y.map(v=>v*c+30*c-30):y.map(v=>v*c),m,x)),c,0);
 if(sh===1)for(const L of[2000,45000])chk('shift'+L,T(()=>fn(N,y.map(v=>v+L),m,x)),1,L);
 if(x)chk('xorigin',T(()=>fn(N,y,m,x.map(v=>v-45000))),1,0);
 for(const nm of ['null',''])if(na){const z=y.map(v=>Number.isNaN(v)?(nm?null:''):v);chk('miss'+nm,T(()=>fn(N,z,m,x)),1,0,1e-9)}
 const d=cmp(old,1,0);if(typeof d=='string')say('OLDERR',d);else if(!(d<1e-6))say('OLDDIFF',d,old.ord??'',base.ord??'',f6([base.mean[0],...(base.upper[0]??[])]),f6([old.mean[0],...(old.upper[0]??[])]));
}
console.log(cnt,bad)
