import {L,N,O,M,js,t,u,z,short} from "./common.mjs";
const n=90; const x1=Array.from({length:n},z),x2=Array.from({length:n},z),g=x1.map((_,i)=>["","b","c"][i%3]),gp=g.map(v=>v||"a"),id=x1.map((_,i)=>"s"+(i%10));
const y=x1.map((v,i)=>3+v-.5*x2[i]+(g[i]==="b"?.5:0)+.6*z()),ord=y.map(v=>v<2.5?"1":v<3.5?"2":"3"),frac=y.map(v=>1/(1+Math.exp(-(v-3)))),pos=y.map(v=>Math.exp(v/3)),st=y.map(()=>u()<.7?1:0);
const X=x1.map((v,i)=>[v,x2[i]]);
const d={x1,x2,g,gp,id,y,ord,frac,pos,st}; const nd={x1:[0,1],x2:[0,1],g:["","b"]},ndp={x1:[0,1],x2:[0,1],gp:["a","b"]};
const same=(lab,f,a,b)=>{for(const [k,m] of Object.entries(L)){const p=js(t(()=>f(m,...a))),q=js(t(()=>f(m,...b)));console.log(p===q?"ok  ":"DIFF",lab,k,short(p,180),p===q?"":"| ref "+short(q,180));}};
for(const [k,f] of [["polr",(m,F,x)=>m.polrPredict(m.polr("ord ~ "+F,d),{newdata:x,type:"probs"}).values],["multinom",(m,F,x)=>m.multinomPredict(m.multinom("ord ~ "+F,d),{newdata:x,type:"probs"})],["betareg",(m,F,x)=>m.betaregPredict(m.betareg("frac ~ "+F,d),{newdata:x})],["gee",(m,F,x)=>m.geePredict(m.geeglm("y ~ "+F,d,{id:"id"}),{newdata:x})],["clm",(m,F,x)=>m.clmPredict(m.clm("ord ~ "+F,d),{newdata:x}).fit],["glm",(m,F,x)=>m.glmPredict(m.glm("st ~ "+F,d,{family:"binomial"}),{newdata:x}).fit],
["cox",(m,F,x)=>m.survfitCoxph(m.coxph("Surv(pos,st) ~ "+F,d),{newdata:x,times:[2]}).at?.surv],["glmer",(m,F,x)=>m.glmerPredict(m.glmer("st ~ "+F+"+(1|id)",d,{family:"binomial"}),{newdata:{...x,id:["s1","s2"]}}).fit]]){
 same(k+" I(g=='')",f,['x1+I(g == "")',nd],['x1+I(gp == "a")',ndp]);
 same(k+" factor",f,['x1+factor(g)',nd],['x1+factor(gp)',ndp]);
 same(k+" x blank",f,['x1+g',{x1:["",1],g:["","b"]}],['x1+g',{x1:[null,1],g:["","b"]}]);
}
const f0=N.geeglm("y ~ x1",d,{id:"id"});
same("gee newoffset",(m,o)=>m.geePredict(m.geeglm("y ~ x1",d,{id:"id"}),{newdata:{x1:[1,2]},newoffset:o}),[["",""]],[[null,null]]);
same("gee newoffset1",(m,o)=>m.geePredict(m.geeglm("y ~ x1",d,{id:"id"}),{newdata:{x1:[1]},newoffset:o}),[[""]],[[null]]);
same("lmer newoffset",(m,o)=>m.lmerPredict(m.lmer("y ~ x1+(1|id)",d),{newdata:{x1:[1,2],id:["s1","s2"]},newoffset:o}).fit,[["",""]],[[null,null]]);
same("survreg newoffset",(m,o)=>m.survregPredict(m.survreg(pos,st,X),{newX:[[1,2]],newOffset:o,type:"lp"}),[[""]],[[null]]);
same("coxarr",(m,o)=>m.survfitCoxph(pos,st,X,{newdata:o,times:[2]}).at?.surv,[[["",""]]],[[[null,null]]]);
same("coxarr part",(m,o)=>m.survfitCoxph(pos,st,X,{newdata:o,times:[2]}).at?.surv,[[["",1]]],[[[null,1]]]);
same("sim lmer",(m,o)=>{m.setSeed(1);return m.simulateLmer(m.lmer("y ~ x1+g+(1|id)",d),{newdata:o,nsim:1})},[{x1:["",1],g:["b","c"],id:["s1","s2"]}],[{x1:[null,1],g:["b","c"],id:["s1","s2"]}]);
same("sim lmer id",(m,o)=>{m.setSeed(1);return m.simulateLmer(m.lmer("y ~ x1+gp+(1|id)",d),{newdata:o,nsim:1})},[{x1:[1,1],gp:["b","c"],id:["s1",""]}],[{x1:[1,1],gp:["b","c"],id:["s1",null]}]);
same("rmamv",(m,o)=>{const p=m.predictRmaMv(m.rmaMv(y,y.map(()=>.2),{mods:X,random:"~ 1 | id",data:{id}}),{newmods:o});return p},[[["",""]]],[[[null,null]]]);
same("crr cov2",(m,o)=>m.predictCrr(m.crr(pos,st.map((s,i)=>s*(1+i%2)),undefined,{cov2:x1.map(v=>[v]),tf:(t)=>t.map(q=>[q])}),undefined,o).slice(0,3),[[[""]]],[[[null]]]);
for(const [nm,f] of Object.entries({approx:(m,o)=>m.approx([1,2,3],[1,4,9],{xout:o}),spline:(m,o)=>m.spline([1,2,3,4],[1,4,9,2],{xout:o}),kreg:(m,o)=>m.ksmooth(x1,y,"normal",.5,{xPoints:o}),ecdf:(m,o)=>m.ecdf(x1).F?.(o)??m.ecdf(x1)(o),fcarima:(m,o)=>m.forecastFromArima(m.forecastArima(y,{order:[1,0,0],xreg:[x1]}),{xreg:[o],h:1}).mean,fcm:(m,o)=>m.forecastFromArima(m.forecastArima(y,{order:[1,0,0],xreg:[x1]}),{newxreg:[o],h:1}).mean}))same(nm,f,[[""]],[[null]]);
