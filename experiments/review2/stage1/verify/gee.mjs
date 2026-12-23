import * as m from "../../stage1/lib/rstats.mjs";
const t=(k,f)=>{try{console.log(k,JSON.stringify(f()).slice(0,300))}catch(e){console.log(k,"E",e.message.slice(0,150))}};
const d={y:[1,2,4,3,6,5,8,7],x:[1,2,3,4,5,6,7,8],t:[9,1,5,2,7,3,8,4],id:[1,1,2,2,3,3,4,4]};d.o=d.t.map(Math.sqrt);
for(const f of ["y ~ x","y ~ x + offset(sqrt(t))","y ~ x + offset(o)"])t("G1 "+f,()=>[m.geeglm(f,d,{id:"id"}).coefficients,m.glm(f,d).coefficients]);
for(const family of ["poisson","quasipoisson"])t("G3 "+family,()=>m.geeQIC(m.geeglm("y ~ x",d,{id:"id",family})));
let s=4;const u=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return(s+.5)/2**32},g=()=>m.qnorm(u());
const q={y:[],id:[],w:[]};for(let i=0;i<400;i++){const a=g(),b=g(),e=[a+.3*b,a-.0*b,b];for(const w of i<200?[1,2,3]:[1,3]){q.y.push(e[w-1]);q.id.push(i);q.w.push(w)}}
const f=m.geeglm("y ~ 1",q,{id:"id",waves:"w",corstr:"unstructured"});const mu=f.coefficients[0],P={};q.y.forEach((v,i)=>{(P[q.id[i]]??={})[q.w[i]]=v-mu});
const phi=q.y.reduce((a,v)=>a+(v-mu)**2,0)/q.y.length,mom=(j,k)=>{let a=0,n=0;for(const c of Object.values(P))if(c[j]!==undefined&&c[k]!==undefined){a+=c[j]*c[k];n++}return +(a/n/phi).toFixed(3)};
console.log("G2 alpha",f.alpha,"by wave",mom(1,2),mom(1,3),mom(2,3));
