import {L,run,rng,norm,J,S} from "./h.mjs";
const r=rng(8);const n=60;
const Gs={plain:[1,2,3],dec:[0.1,0.2,0.1+0.2],big:[100000,123456,2e5],neg:[-1,0,1.5],date:[20240101,20240102,1e15],str:["","u","v"],bool:[true,false,true],strnum:["1","2","1.0"],huge:[1/3,2/3,1e-5],inf:[1,2,Infinity]};
const near=(a,b)=>{const A=[a].flat(3),B=[b].flat(3);return A.length===B.length&&A.every((v,i)=>typeof v!=="number"?v===B[i]:Math.abs(v-B[i])<1e-6*(1+Math.abs(v))||Number.isNaN(v)&&Number.isNaN(B[i]))};
for(const gk in Gs){const G=Gs[gk];const d={g:[],x:[],y:[],c:[],p:[],o:[],s:[],id:[],b:[]};for(let i=0;i<n;i++){d.g.push(G[i%3]);d.x.push(+norm(r).toFixed(2));const e=(i%3)*.3+.4*d.x[i]+norm(r);d.y.push(+e.toFixed(2));d.c.push(Math.max(0,Math.round(e+1)));d.b.push(e>0.3?1:0);d.p.push(+(1/(1+Math.exp(-e))).toFixed(3));d.o.push(["a","b","c"][e<0?0:e<1?1:2]);d.s.push(["q","r"][Math.floor(r()*2)]);d.id.push(1+(i>>2))}
 const forms=typeof G[0]==="number"?[["factor()","factor(g)",{}],["levels","g",{levels:{g:G}}]]:[["plain","g",{}]];
 const out=[];
 for(const [fn,g,o] of forms)for(const v of ["new","old"]){const m=L[v];
 const M={lm:()=>{const f=m.lm(`y~x+${g}`,d,o);return [q=>m.predict(f,q).fit,f.fittedValues??f.fitted]},
 glm:()=>{const f=m.glm(`b~x+${g}`,d,{family:"binomial",...o});return [q=>m.glmPredict(f,{newdata:q,type:"response"}).fit,f.fittedValues??f.fitted]},
 beta:()=>{const f=m.betareg(`p~x+${g}`,d,fn==="levels"?null:{});return [q=>m.betaregPredict(f,{newdata:q}),m.betaregPredict(f)]},
 multi:()=>{const f=m.multinom(`o~x+${g}`,d,o);return [q=>m.multinomPredict(f,{newdata:q,type:"probs"}),m.multinomPredict(f,{type:"probs"})]},
 polr:()=>{const f=m.polr(`o~x+${g}`,d,o);return [q=>m.polrPredict(f,{newdata:q,type:"probs"}),m.polrPredict(f,{type:"probs"})]},
 clm:()=>{const f=m.clm(`o~x+${g}`,d,o);return [q=>m.clmPredict(f,{newdata:q}).fit,m.clmPredict(f,{newdata:{x:d.x,g:d.g}}).fit]},
 gee:()=>{const f=m.geeglm(`c~x+${g}`,d,{id:"id",family:"poisson",...o});return [q=>m.geePredict(f,{newdata:q}),m.geePredict(f)]},
 lmer:()=>{const f=m.lmer(`y~x+${g}+(1|id)`,d,o);return [q=>m.lmerPredict(f,{newdata:{...q,id:d.id}}).fit,f.fitted??m.lmerPredict(f).fit]},
 nb:()=>{const f=m.glmNb(`c~x+${g}`,d,o);return [q=>m.glmPredict(f,{newdata:q}).fit,m.glmPredict(f).fit]},
 rq:()=>{const f=m.rq(`y~x+${g}`,d,o);return [q=>m.rqPredict(f,q),f.fitted??f.fittedValues]},
 };
 for(const k in M){const t=run(M[k]);if(typeof t==="string"){if(v==="new"&&!/Cannot read|null/.test(t))out.push(`${fn}/${v}/${k}: FIT ${t.slice(0,90)}`);continue}const a=run(()=>t[0]({x:d.x,g:d.g}));const ok=typeof a!=="string"&&near(a,t[1]);
  const one=run(()=>t[0]({x:[d.x[2]],g:[d.g[2]],}));const ok1=k==="lmer"||typeof one!=="string"&&near([one].flat(3)[0],[a].flat(3)[(["multi","polr","clm"].includes(k)?3:1)*2]);
  if(!ok||!ok1)out.push(`${fn}/${v}/${k}: ${ok} ${ok1} ${S(a,100)} ${S(one,100)}`)}}
 console.log(gk,out.length?"\n  "+out.join("\n  "):"ok");}
