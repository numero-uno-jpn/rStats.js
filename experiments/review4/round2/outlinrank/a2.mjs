import {L,run,rng,norm,J,S} from "./h.mjs";
const r=rng(5);const n=40;const d={x:[],g:[],b:[],y:[],t:[],id:[],c:[],s:[]};
for(let i=0;i<n;i++){d.x.push(+norm(r).toFixed(2));d.g.push(i%3+1);d.b.push(i%2===0);d.y.push(+norm(r).toFixed(2));d.id.push(i>>2);d.c.push(i%4);d.t.push(["","u","v"][(i>>1)%3]);d.s.push(["p","q"][(i>>3)%2])}
for(const v of ["new","mid","old"]){const m=L[v];console.log("==",v);
 const F={x:m.lm("y~x",d),xg:m.lm("y~x+g",d,{levels:{g:["1","2","3"]}}),b:m.lm("y~b",d),t:m.lm("y~t",d), sx:m.lm("y~poly(x,2)",d),lx:m.lm("y~log(x+10)",d)};
 for(const [k,nds] of [["x",[{x:[""]},{x:["",null]},{x:["",""]},{x:[null]}]],["xg",[{x:[1],g:[""]},{x:[1],g:[null]},{x:[""],g:[1]},{x:[1,1],g:["",1]},{x:[""],g:["1"]}]],["b",[{b:[""]},{b:["",true]}]],["t",[{t:[""]},{t:["","u"]},{t:["",null]},{t:[null]}]],["sx",[{x:[""]},{x:["",1]}]],["lx",[{x:[""]},{x:["",1]}]]])
  for(const q of nds)console.log(k,JSON.stringify(q),S(run(()=>m.predict(F[k],q)),200));
 const lm=run(()=>m.lmer("y~x+(1|id)",d));for(const q of [{x:[""],id:[1]},{x:[1],id:[""]},{x:[1,1],id:["",2]}])console.log("lmer",JSON.stringify(q),S(run(()=>m.predictLmer?m.predictLmer(lm,{newdata:q}):m.lmerPredict(lm,{newdata:q})),200));
 // emmeans etc of factor with level ""
 const ft=m.lm("y~t*s+x",d);
 for(const [nm,q] of Object.entries({emm:()=>m.emmSummary(m.emmeans(ft,"t")).data,em2:()=>m.emmSummary(m.emmeans(ft,"~t|s")).data,anova:()=>m.anova(ft),Anova:()=>(m.Anova??m.anovaCar)?.(ft),drop1:()=>m.drop1(ft),step:()=>m.step(ft).coefficients??m.step(ft),joint:()=>m.jointTests(ft),trends:()=>m.emmSummary(m.emtrends(m.lm("y~t*x",d),"t",{var:"x"})).data}))
  {const o=run(q);const d2={...d,t:d.t.map(z=>z===""?"Aempty":z)};console.log(nm,S(o,260))}
}
