import {L,N,O,js,t,u,z,short} from "./common.mjs";
const n=90; const x1=Array.from({length:n},z),x2=Array.from({length:n},z),g=x1.map((_,i)=>"abc"[i%3]),id=x1.map((_,i)=>"s"+(i%10)),num=x1.map((_,i)=>[1,2,3][(i*7+(i>>2))%3]);
const lg=x1.map(()=>u()<.5);
const y=x1.map((v,i)=>3+v-.5*x2[i]+(g[i]==="b"?.5:0)+.4*z()+.3*(i%10-4.5)/3),bin=y.map(v=>v+z()>3?1:0),pos=y.map(v=>Math.exp(v/3)),st=y.map(()=>u()<.7?1:0),ord=y.map(v=>v<2.5?"1":v<3.5?"2":"3"),frac=y.map(v=>1/(1+Math.exp(-(v-3)))),cnt=y.map(v=>Math.max(0,Math.round(v)));
const g0=g.map(v=>v==="a"?"":v); // level ""
const mk=(G)=>({x1,x2,g:G,id,num,y,bin,pos,st,ord,frac,cnt,lg,off:x1.map((_,i)=>.1*(i%2))});
const F="x1 + g + factor(num) + offset(off)", F2="x1 + g";
const C={
 lm:[(m,d)=>m.lm("y ~ "+F,d),(m,f,n)=>m.predict(f,n)],
 glm:[(m,d)=>m.glm("bin ~ "+F,d,{family:"binomial"}),(m,f,n)=>m.glmPredict(f,{newdata:n,type:"response"})],
 glmnb:[(m,d)=>m.glmNb("cnt ~ "+F2,d),(m,f,n)=>m.glmPredict(f,{newdata:n})],
 gee:[(m,d)=>m.gee("y ~ "+F2,d,{id:"id"}),(m,f,n)=>m.geePredict(f,{newdata:n})],
 polr:[(m,d)=>m.polr("ord ~ "+F2,d),(m,f,n)=>m.polrPredict(f,{newdata:n,type:"probs"})],
 clm:[(m,d)=>m.clm("ord ~ "+F2,d),(m,f,n)=>m.clmPredict(f,{newdata:n})],
 clmm:[(m,d)=>m.clmm("ord ~ x1 + g + (1|id)",d),(m,f,n)=>m.clmmPredict(f,{newdata:n})],
 multinom:[(m,d)=>m.multinom("ord ~ "+F2,d),(m,f,n)=>m.multinomPredict(f,{newdata:n,type:"probs"})],
 betareg:[(m,d)=>m.betareg("frac ~ "+F2+" | x2",d),(m,f,n)=>m.betaregPredict(f,{newdata:n})],
 rq:[(m,d)=>m.rq("y ~ "+F2,d),(m,f,n)=>m.rqPredict(f,n)],
 rqint:[(m,d)=>m.rq("y ~ "+F2,d),(m,f,n)=>m.rqPredictInterval(f,n,{interval:"confidence"})],
 lmer:[(m,d)=>m.lmer("y ~ "+F+" + (1|id)",d),(m,f,n)=>m.lmerPredict(f,{newdata:n})],
 lmers:[(m,d)=>m.lmer("y ~ "+F+" + (x1|id)",d),(m,f,n)=>m.lmerPredict(f,{newdata:n,allowNewLevels:true,seFit:true})],
 glmer:[(m,d)=>m.glmer("bin ~ x1 + g + (1|id)",d,{family:"binomial"}),(m,f,n)=>m.glmerPredict(f,{newdata:n,type:"response"})],
 lmersim:[(m,d)=>m.lmer("y ~ x1 + g + (1|id)",d),(m,f,n)=>{m.setSeed(1);return m.lmerSimulate(f,{newdata:n,nsim:1})}],
 survreg:[(m,d)=>m.survreg("Surv(pos, st) ~ "+F2,d),(m,f,n)=>m.survregPredict(f,{newdata:n,type:"lp"})],
 cox:[(m,d)=>1,(m,f,n)=>m.survfitCoxph("Surv(pos, st) ~ x1 + g",f.d??globalThis.D,{newdata:n,times:[2,3]}).at],
 nls:[(m,d)=>m.nls("y ~ a + b*x1",d,{start:{a:1,b:1}}),(m,f,n)=>m.nlsPredict(f,{newdata:n})],
 nb:[(m,d)=>m.naiveBayes("ord ~ x1 + g",d),(m,f,n)=>m.naiveBayesPredict(f,n,{type:"raw"})],
};
const base={x1:[.5,-1,.2],x2:[0,.3,1],g:["b","c","b"],num:[1,2,3],off:[.1,0,.2],id:["s1","s2","s3"],y:[1,2,3],lg:[true,false,true]};
const variants=(e)=>{const o={};for(const k of ["x1","g","num","off","id"]){o[k+" all"]={...base,[k]:[e,e,e]};o[k+" one"]={...base,[k]:[base[k][0],e,base[k][2]]};}o["single row"]=Object.fromEntries(Object.entries(base).map(([k,v])=>[k,k==="x1"?[e]:[v[0]]]));o["everything"]=Object.fromEntries(Object.entries(base).map(([k,v])=>[k,[e,v[1]]]));return o;};
for(const [gn,G] of [["plain",g],['lev""',g0]]){ const d=mk(G); globalThis.D=d;
for(const [k,[fit,run]] of Object.entries(C)){
 const f=t(()=>fit(N,d)),fo=t(()=>fit(O,d)); if(typeof f==="string"){console.log(k,gn,"FIT",f);continue}
 const A=variants(""),B=variants(null);
 for(const v of Object.keys(A)){const a=js(t(()=>run(N,f,A[v]))),b=js(t(()=>run(N,f,B[v])));
  if(a!==b)console.log(k,gn,v,'"":',short(a,160)," null:",short(b,160),(gn!=="plain"?" OLD\"\":"+short(js(t(()=>run(O,fo,A[v]))),160):""));}
 const a=js(t(()=>run(N,f,base))),b=js(t(()=>run(O,fo,base))); console.log(k,gn,a===b?"ordinary":"ORDINARY DIFF",short(a,100),a===b?"":short(b,100));
}}
