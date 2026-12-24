import {L,run,rng,norm,J,S} from "./h.mjs";
const r=rng(3);const n=60;
const base={x:[],z:[],g:[],s:[],b:[],y:[],c:[],p:[],o:[],w:[],id:[]};
for(let i=0;i<n;i++){base.x.push(+norm(r).toFixed(2));base.z.push(+norm(r).toFixed(2));base.g.push(i%3+1);base.s.push(["a","b","c"][(i*7+(i>>2))%3]);base.b.push((i*5+(i>>3))%2===0);base.w.push(1+i%2);base.id.push(1+(i>>2));
 const e=0.5*base.x[i]+(i%3)*.4+norm(r);base.y.push(+e.toFixed(2));base.c.push(Math.max(0,Math.round(e+1)));base.p.push(+(1/(1+Math.exp(-e))).toFixed(3));base.o.push(["lo","mi","hi"][e<0?0:e<1?1:2])}
const miss={x:3,g:7,b:11,y:20,w:30};
const mk=v=>{const d=Object.fromEntries(Object.entries(base).map(([k,a])=>[k,[...a]]));for(const k in miss)d[k][miss[k]]=v;d.c[21]=v;d.p[22]=v;return d};
const rm=()=>{const drop=new Set([...Object.values(miss),21,22]);return Object.fromEntries(Object.entries(base).map(([k,a])=>[k,a.filter((_,i)=>!drop.has(i))]))};
const E=mk(""),N=mk(null),NaNd=mk(NaN);
const lv={g:["1","2","3"]};
const nd={x:[1,"",0.3,.2],z:[1,2,3,1],g:[1,2,"",3],s:["a","b","c","a"],b:[true,"",false,true],id:[1,2,3,4],w:[1,1,1,1]};
const ndN=JSON.parse(JSON.stringify(nd),(k,v)=>v===""?null:v);
const one=(o)=>Object.fromEntries(Object.entries(o).map(([k,a])=>[k,[a[1]]]));
const f={
 lm:m=>d=>m.lm("y~x*factor(g)+s+b",d),
 lmlev:m=>d=>m.lm("y~x*g+s+b",d,{levels:lv}),
 lmw:m=>d=>m.lm("y~x+s+b",d,{weights:d.w}),
 lmwn:m=>d=>m.lm("y~x+s+b",d,{weights:"w"}),
 glm:m=>d=>m.glm("c~x+g+s+b",d,{family:"poisson",levels:lv}),
 glmb:m=>d=>m.glm("b~x+g",d,{family:"binomial",levels:lv}),
 glmNb:m=>d=>m.glmNb("c~x+g+s+b",d),
 betareg:m=>d=>m.betareg("p~x+factor(g)+b",d),
 multinom:m=>d=>m.multinom("s~x+g+b",d),
 polr:m=>d=>m.polr("o~x+g+b",d,{levels:{o:["lo","mi","hi"]}}),
 clm:m=>d=>m.clm("o~x+g+b",d,{levels:{o:["lo","mi","hi"]}}),
 gee:m=>d=>m.gee("c~x+g+b",d,{id:"id",family:"poisson",corstr:"exchangeable"}),
 geeglm:m=>d=>m.geeglm("c~x+g+b",d,{id:"id",family:"poisson",corstr:"exchangeable"}),
 lmer:m=>d=>m.lmer("y~x+g+b+(1|id)",d,{levels:lv}),
 glmer:m=>d=>m.glmer("c~x+g+b+(1|id)",d,{family:"poisson"}),
 aov:m=>d=>m.aov("y~g+s+b",d,{levels:lv}),
 rlm:m=>d=>m.rlm("y~x+g+b",d),
 rq:m=>d=>m.rq("y~x+g+b",d),
 loess:m=>d=>m.loess("y~x",d),
 nls:m=>d=>m.nls("y~a+k*x",d,{start:{a:0,k:1}}),
 tobit:m=>d=>m.tobit("c~x+g+b",d),
};
const V={};
for(const k in f){for(const v of ["new","mid","old"]){const m=L[v];
 const a=run(()=>f[k](m)(E)),b=run(()=>f[k](m)(N)),c=run(()=>f[k](m)(rm()));
 const co=x=>typeof x==="string"?x:J([x.coefficients??x.coef??x.fixef??x.beta??x.table??x.fitted]);
 console.log(k,v,"empty==null",co(a)===co(b),"null==rm",co(b)===co(c), co(a)===co(b)&&v!=="new"?"":co(a).slice(0,150)+" | "+(co(a)===co(b)?"":co(b).slice(0,120)));
 if(v!=="old"&&typeof b!=="string"){const pname=k.startsWith("lm")&&k!=="lmer"?"predict":k.startsWith("glm")&&k!=="glmer"&&k!=="glmNb"?"glmPredict":k+"Predict";
  const P=m[pname]??m["predict"+k[0].toUpperCase()+k.slice(1)];
  if(!P){console.log("   no predict fn for",k);continue}
  for(const [nm,q,qn] of [["4",nd,ndN],["1",one(nd),one(ndN)]]){
  for(const form of [q=>P(b,q),q=>P(b,{newdata:q})]){const pa=run(()=>form(q)),pb=run(()=>form(qn));
  if(typeof pb!=="string"||!/newdata|option|unknown/i.test(pb)) console.log("   pred",nm,v,J(pa)===J(pb),S(pa,130),"|",J(pa)===J(pb)?"":S(pb,130));}}
 }}}
