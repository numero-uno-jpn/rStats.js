import * as R from "../../stage1/lib/rstats.mjs";
const time=[2,3,5,6,7,9],status=[1,1,0,1,1,0],weights=[1.5,.7,1.2,.9,1.1,.6];
for(const ctype of [1,2]){const f=R.survfit(time,status,{weights,ctype});console.log("ctype",ctype,f.stdErr[0],f.lower[0],f.upper[0])}
let s=11; const u=()=>{s=(s*48271)%2147483647; return s/2147483647}; const g=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(2*Math.PI*u());
// UN repro
s=3;const groups=10,per=5;const inner=[],st=[],x=[],y=[],v=[],t=[],mod=[],arm=[];
for(let i=0;i<groups;i++){const a=g(),b=g(),sh=g();for(let j=0;j<per;j++){const xx=g();x.push(xx);st.push("s"+i);arm.push("a"+j);const tt=j+u()*.5+j*.3;t.push(tt);u();u();const vv=.05+u()*.2;v.push(vv);mod.push(u());y.push(1+.5*a+.6*b*xx+.4*sh*(j%2?1:.3)+g()*Math.sqrt(vv)+g()*.3+.2*mod.at(-1))}}
const data={st,arm,mod,obs:y.map((_,i)=>"o"+i)};const r=x=>+x.toFixed(4);
console.log(JSON.stringify({y:y.map(r),v:v.map(r),mod:mod.map(r)}));
const yy=y.map(r),vv=v.map(r);data.mod=mod.map(r);
for(const control of [undefined,{tau2Init:[1,1,1,1,1],sigma2Init:[.05]}]){const f=R.rmaMv(yy,vv,{data,mods:"~ mod",random:["~ arm | st","~ 1 | obs"],struct:"UN",...(control?{control}:{})});console.log("UN",f["fit.stats"].REML.ll,f.sigma2,f.tau2.map(r),f.beta.map(b=>r(Array.isArray(b)?b[0]:b)),f.warnings)}
const pm=R.metamean([20,30,40,25],[5.1,5.4,4.9,5.2],[1,1.2,.8,1.1],{nullEffect:5});console.log(pm["pval.random"],R.metacum(pm,{pooled:"random"}).pval.at(-1),R.trimfill(pm).meta["pval.random"]);
const p={time:Array.from({length:48},(_,i)=>50+i*.3+5*Math.sin(i*Math.PI/6)+((i*7919)%11)/11)};console.log(R.findfrequency(p.time),R.findfrequency(p.time.map(a=>a*1e160)));
let z=31;const uu=()=>{z=(z*48271)%2147483647;return z/2147483647};const gg=()=>Math.sqrt(-2*Math.log(uu()))*Math.cos(2*Math.PI*uu());
for(let it=0;it<100;it++){const x=Array.from({length:60},(_,i)=>Math.exp(2+.01*i+gg()*(.1+uu())));const a=R.boxCoxLambda(x,{method:"loglik",lower:-0.7});const b=R.boxCoxLambda(x,{method:"loglik"});if(b===0&&Math.abs(a)>.01){console.log("bcl",it,"lower -0.7:",a,"default:",b);break}}
