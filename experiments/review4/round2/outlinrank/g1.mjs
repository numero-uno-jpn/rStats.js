import {L,run,rng,norm,J,S} from "./h.mjs";const m=L.new,o=L.old;
const M=m.metagen([1.2,.9,.8,.5,.3,.35,.31],[.6,.5,.4,.3,.1,.12,.11]);const t=m.trimfill(M);console.log(S(run(()=>m.funnelPlotData(t)),700));
for(const l of ["Ja","De"])console.log(m.format(m.trimfill(M,{side:"right"}),{locale:m["locale"+l]()}).slice(-120));
// matrix rows / glm offset
const r=rng(2);const n=30;const x=Array.from({length:n},()=>[+norm(r).toFixed(2),+norm(r).toFixed(2)]);const y=x.map(q=>+(q[0]-q[1]+norm(r)).toFixed(2));const c=x.map(q=>{const p=1/(1+Math.exp(-q[0]));const k=[0,1,2,3,4].filter(()=>r()<p).length;return [k,5-k]});
const rm=(a,i)=>a.filter((_,k)=>!i.includes(k)),nu=(a,i,v=null)=>a.map((q,k)=>i.includes(k)?v:q);
for(const v of ["new","mid","old"]){const m=L[v];const cf=f=>S(run(()=>f().coefficients),160);
 for(const idx of [[0],[3],[0,1,29]]){console.log(v,idx,"lm x null",cf(()=>m.lm(nu(x,idx),y))===cf(()=>m.lm(rm(x,idx),rm(y,idx))),"glm x",cf(()=>m.glm(nu(x,idx),y,{family:"gaussian"}))===cf(()=>m.glm(rm(x,idx),rm(y,idx),{family:"gaussian"})),"glm y",cf(()=>m.glm(x,nu(c,idx),{family:"binomial"}))===cf(()=>m.glm(rm(x,idx),rm(c,idx),{family:"binomial"})),"undef",cf(()=>m.glm(x,nu(c,idx,undefined),{family:"binomial"}))===cf(()=>m.glm(rm(x,idx),rm(c,idx),{family:"binomial"})), "'' row",cf(()=>m.lm(nu(x,idx,""),y)).slice(0,60), "''el",cf(()=>m.lm(nu(x,idx,["",1]),y))===cf(()=>m.lm(rm(x,idx),rm(y,idx))), "''ely",cf(()=>m.glm(x,nu(c,idx,["",1]),{family:"binomial"}))===cf(()=>m.glm(rm(x,idx),rm(c,idx),{family:"binomial"})))}
 const f=m.lm(x,y),g=m.glm(x,c,{family:"binomial"});
 for(const nd of [[null,[1,2]],[[1,2],null],[["",1],[1,2]],[null],[[null,1]],[Float64Array.of(1,2),[1,2]]])console.log(v,"pred",J(nd),S(run(()=>m.predict(f,nd).fit)),S(run(()=>m.glmPredict(g,{newdata:nd}).fit)));
 const f1=m.lm(x.map(q=>q[0]),y);for(const nd of [[null,1],["",1],[""],[null],[NaN],[true,false],Float64Array.of(1,2)])console.log(v,"pred1",J(nd),S(run(()=>m.predict(f1,nd).fit)));
 console.log(v,"bool x",cf(()=>m.lm(y.map(z=>z>0),y)),cf(()=>m.glm(y.map(z=>z>0),y,{family:"gaussian"})),"bool col",cf(()=>m.lm(x.map((q,i)=>[q[0],i%2===0]),y)));
 const d={y:c.map(q=>q[0]),x:x.map(q=>q[0]),z:x.map(q=>q[1]),e:c.map(()=>2)};
 for(const [nm,off] of [["zeros",new Array(n).fill(0)],["zeros+NaN",nu(new Array(n).fill(0),[3],NaN)],["typed0",new Float64Array(n)],["ones",new Array(n).fill(1)],["-0/''",nu(new Array(n).fill(0),[3],"")]]){const G=run(()=>m.glm("y~x+offset(log(e))",d,{family:"poisson",offset:off}));console.log(v,"off",nm,typeof G==="string"?G:S(G.coefficients),S(run(()=>m.glmPredict(G,{newdata:{x:[1,2],e:[1,2]}}).fit)),S(run(()=>m.glmPredict(G,{newdata:{x:[1,2],e:[1,2]},newoffset:[1,1]}).fit)))}
}
