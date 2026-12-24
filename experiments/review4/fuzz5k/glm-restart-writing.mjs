import * as N from "./new.mjs"; import * as O from "./released.mjs";
for(const L of [N,O]) L.setWarningHandler?.(()=>{});
let seed=1; const u=()=>{seed=(seed*48271)%2147483647; return seed/2147483647}; const nr=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(2*Math.PI*u());
const run=(f)=>{try{return f()}catch(e){return {err:e.message}}};
const T={};
const fams=[["Gamma","inverse"],["Gamma","identity"],["poisson","identity"],["inverse.gaussian","1/mu^2"],["poisson","sqrt"],["binomial","log"],["binomial","identity"]];
for(const [family,link] of fams){const t=T[family+"/"+link]={n:0,oldErr:0,newErr:0,changed:0,badScore:0,notConv:0,param:0,mono:0,msgs:{}};
for(let k=0;k<1500;k++){const n=5+Math.floor(u()*20), org=[0,0,2000][Math.floor(u()*3)];
 const x1=Array.from({length:n},()=>org+Math.round(80+20*nr())/10), g=Array.from({length:n},(_,i)=>"abc"[i%3]);
 const y=x1.map(()=>family==="binomial"?(u()<.5?1:0):family==="poisson"?Math.floor(-Math.log(u())*3):Math.max(1e-4,+(Math.exp(1.5*nr())).toPrecision(2)));
 const d={x1,g,y,xc:x1.map(v=>v-org-8),x9:x1.map(v=>v*1000)}; const o={family,link};
 const form=k%2?"y ~ x1":"y ~ x1 + g";
 const a=run(()=>N.glm(form,d,o)), b=run(()=>O.glm(form,d,o)); t.n++;
 if(b.err){t.oldErr++;} if(a.err){t.newErr++; t.msgs[a.err.slice(0,70)]=(t.msgs[a.err.slice(0,70)]??0)+1;}
 if(!a.err&&!b.err&&(a.deviance!==b.deviance)) t.changed++;
 if(b.err&&!a.err){
  if(!a.converged){t.notConv++;continue}
  if((family==="Gamma"&&link==="inverse")){const s=[x1.map(()=>1),x1].map(c=>{let g=0,h=0;c.forEach((v,i)=>{g+=v*(a.fittedValues[i]-y[i]);h+=Math.abs(v)*(a.fittedValues[i]+y[i])});return Math.abs(g/h)}); if(Math.max(...s)>1e-5){t.badScore++; if(t.badScore<4)console.log("score",s,a.iter,a.boundary,JSON.stringify({x1,y,form}))}}
  for(const f2 of [form.replace("x1","xc"),form.replace("x1","x9"),form.includes("g")?"y ~ 0 + g + x1":"y ~ x1 + 1"]){const c=run(()=>N.glm(f2,d,o)); if(c.err||Math.abs(c.deviance-a.deviance)>1e-5*(1+a.deviance)){t.param++; if(t.param<4)console.log(family,link,form,f2,a.deviance,a.boundary,c.err??c.deviance,c.boundary,c.converged)}}
 }}
 }
console.log(JSON.stringify(T,null,1));
const d={x1:[8.2,8.9,8,6.6,10,7.2],y:[0.49,0.0045,1.7,0.2,0.034,0.66]};const f=N.glm("y ~ x1",d,{family:"Gamma",link:"inverse"});console.log(f.deviance,f.iter,f.converged,f.warnings,f.coefficients)
