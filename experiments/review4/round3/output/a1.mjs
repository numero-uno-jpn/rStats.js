import {L,js,t,u,z,short} from "./common.mjs";
const n=60; const x1=Array.from({length:n},z),x2=Array.from({length:n},z),g=x1.map((_,i)=>"abc"[i%3]),id=x1.map((_,i)=>"s"+(i%10)),num=x1.map((_,i)=>[1,2,3][(i*7)%3]);
const y=x1.map((v,i)=>3+v-.5*x2[i]+.4*z()),bin=y.map(v=>v+z()>3?1:0),pos=y.map(v=>Math.exp(v/3)),st=y.map(()=>u()<.7?1:0),ord=y.map(v=>v<2.5?"1":v<3.5?"2":"3"),frac=y.map(v=>1/(1+Math.exp(-(v-3)+.2))),cnt=y.map(v=>Math.max(0,Math.round(v)));
const X=x1.map((v,i)=>[v,x2[i]]);
const d={x1,x2,g,id,num,y,bin,pos,st,ord,frac,cnt,off:x1.map(()=>.1)};
const C={ // name: m => [fit, (fit,nd)=>result, kind]
 lmX:[m=>m.lm(X,y),(m,f,n)=>m.predict(f,n),"m"],
 lmv:[m=>m.lm(x1,y),(m,f,n)=>m.predict(f,n),"v"],
 lmci:[m=>m.lm(X,y),(m,f,n)=>m.predict(f,n,{interval:"confidence"}),"m"],
 band:[m=>m.lm(x1,y),(m,f,n)=>m.predictionBandData(f,n),"v"],
 glmX:[m=>m.glm(X,bin,{family:"binomial"}),(m,f,n)=>m.glmPredict(f,{newdata:n,type:"response"}),"m"],
 glmoff:[m=>m.glm(X,cnt,{family:"poisson",offset:d.off}),(m,f,n)=>m.glmPredict(f,{newdata:X.slice(0,n.length),newoffset:n}),"v"],
 lda:[m=>m.lda(X,g),(m,f,n)=>m.ldaPredict(f,{newdata:n}),"m"],
 ldav:[m=>m.lda(x1.map(v=>[v]),g),(m,f,n)=>m.ldaPredict(f,{newdata:n}),"v"],
 nb:[m=>m.naiveBayes(X,g),(m,f,n)=>m.naiveBayesPredict(f,n,{type:"raw"}),"m"],
 ppr:[m=>m.ppr(X,y,{nterms:1}),(m,f,n)=>m.pprPredict(f,n),"m"],
 loess:[m=>m.loess(X,y),(m,f,n)=>m.predictLoess(f,n),"m"],
 loessv:[m=>m.loess(x1,y),(m,f,n)=>m.predictLoess(f,n),"v"],
 crr:[m=>m.crr(pos,st.map((s,i)=>s*(1+i%2)),X),(m,f,n)=>m.predictCrr(f,n),"m"],
 princomp:[m=>m.princomp(X),(m,f,n)=>m.princompPredict(f,n),"m"],
 glmnet:[m=>m.glmnet(X,y),(m,f,n)=>m.glmnetPredict(f,n,{s:[.1]}),"m"],
 glmnetoff:[m=>m.glmnet(X,y,{offset:d.off}),(m,f,n)=>m.glmnetPredict(f,X.slice(0,n.length),{s:[.1],newoffset:n}),"v"],
 survreg:[m=>m.survreg(pos,st,X),(m,f,n)=>m.survregPredict(f,{newX:n,type:"lp"}),"m"],
 cox:[m=>m.coxph(pos,st,X),(m,f,n)=>m.survfitCoxph(f,pos,st,{newdata:n}),"m"],
 ss:[m=>m.smoothSpline(x1,y),(m,f,n)=>m.predictSmoothSpline(f,n),"v"],
 bs:[m=>m.bs(x1,{df:4}),(m,f,n)=>m.predictBasis(f,n).basis,"v"],
 ns:[m=>m.ns(x1,{df:4}),(m,f,n)=>m.predictBasis(f,n).basis,"v"],
 interp:[m=>m.interpSpline?.(x1,y),(m,f,n)=>m.predictSpline(f,n),"v"],
 rma:[m=>m.rma(y,y.map(()=>.2),{mods:X}),(m,f,n)=>m.predictRma(f,{newmods:n}),"m"],
 rma1:[m=>m.rma(y,y.map(()=>.2),{mods:x1.map(v=>[v])}),(m,f,n)=>m.predictRma(f,{newmods:n}),"v"],
 rmamv:[m=>m.rmaMv(y,y.map(()=>.2),{mods:X,random:[{inner:"1",outer:id}]}),(m,f,n)=>m.predictRmaMv(f,{newmods:n}),"m"],
 arima:[m=>m.arima(y,{order:[1,0,0],xreg:[x1]}),(m,f,n)=>m.predictArima(f,n.length,{newxreg:[n]}),"v"],
 farima:[m=>m.forecastArimaFit?.(y,{order:[1,0,0],xreg:[x1]}),(m,f,n)=>m.predictArima(f,n.length,{newxreg:[n]}),"v"],
 qcc:[m=>0,(m,f,n)=>m.qcc(y,{type:"xbar.one",newdata:n}),"v"],
 qccm:[m=>0,(m,f,n)=>m.qcc(X,{type:"xbar",newdata:n}),"m"],
 qccp:[m=>0,(m,f,n)=>m.qcc(cnt,{type:"p",sizes:50,newdata:n,newsizes:50}),"v"],
 cusum:[m=>0,(m,f,n)=>m.cusum(X,{newdata:n}),"m"], cusumv:[m=>0,(m,f,n)=>m.cusum(y,{newdata:n}),"v"],
 ewma:[m=>0,(m,f,n)=>m.ewma(X,{newdata:n}),"m"], ewmav:[m=>0,(m,f,n)=>m.ewma(y,{newdata:n}),"v"],
 mqcc:[m=>0,(m,f,n)=>m.mqcc(X,{type:"T2.single",newdata:n}),"m"],
};
const V=[["alone",e=>[e]],["two",e=>[e,e]],["beside",e=>[e,.5]],["beside2",e=>[.5,e,-1]]],
 Mx=[["alone",e=>[[e,e]]],["part",e=>[[e,.5]]],["col",e=>[[e,.5],[e,-1]]],["rows",e=>[[e,e],[.5,.2]]],["col2",e=>[[.1,e],[.5,e]]]];
for(const [k,[fit,run,kind]] of Object.entries(C)){
 const res={};
 for(const [ln,m] of Object.entries(L)){ const f=t(()=>fit(m)); if(typeof f==="string"){console.log(k,ln,"FIT",f);continue}
  for(const [vn,mk] of kind==="v"?V:Mx){ const a=js(t(()=>run(m,f,mk("")))),b=js(t(()=>run(m,f,mk(null))));
   if(a!==b){console.log(k,ln,vn,'"":',short(a),"\n      null:",short(b));}}
  if(ln!=="mid")res[ln]=js(t(()=>run(m,f,kind==="v"?[.5,-.3]:[[.5,.2],[-.3,1]])));
 }
 if(res.new!==res.old)console.log(k,"ORDINARY differs",short(res.new),short(res.old)); else console.log(k,"ordinary",short(res.new,90));
}
