import * as m from "../../stage1/lib/rstats.mjs";
const t=(k,f)=>{try{console.log(k,JSON.stringify(f()).slice(0,260))}catch(e){console.log(k,"E",e.message.slice(0,150))}};
const x=[1,2,3,4,5,6,7,8,9,10,11,12],e=[.1,-.2,.15,-.05,.3,-.25,.05,-.1,.2,-.15,.12,-.07],y=x.map((v,i)=>2+3*v+e[i]);
for(const V of [1e6,1e10,1e14,1e17])t("F1 "+V,()=>{const r=m.rlm("y ~ x",{x,y:y.map((v,i)=>i===5?V:v)});return [r.coefficients,r.converged,r.warnings]});
const z=y.map((v,i)=>i===11?v+4:v);for(const o of [0,1e11,1e13])t("F2 +"+o,()=>{const r=m.rlm("y ~ x",{x,y:z.map(v=>v+o)});return [Object.values(r.coefficients).map((c,i)=>i?c:c-o),r.converged,r.warnings]});
const q={y:[2,2,1,1,1,1,1,0],x1:[1,0,0,1,0,2,1,1],x2:[1,2,2,2,1,0,1,0]},rho=c=>q.y.reduce((a,v,i)=>{const r=v-c[0]-c[1]*q.x1[i]-c[2]*q.x2[i];return a+r*(.25-(r<0?1:0))},0);
for(const method of ["br","fn"])t("F3 "+method,()=>{const r=m.rq("y ~ x1 + x2",q,{tau:.25,method});const c=r.coefficients.flat?.()??r.coefficients;return [c,rho(c),r.warnings]});console.log("F3 rho(0,0,.5)",rho([0,0,.5]));
const n={x:[1e9,2e9,3e9,4e9,5e9],y:[1.02,1.98,3.01,3.97,5.02]};for(const o of [{algorithm:"port",lower:0},{}])t("F4 "+(o.algorithm??"default"),()=>{const r=m.nls("y ~ k*x",n,{start:{k:5e-8},...o});return [r.coefficients,r.deviance,r.converged??r.convInfo]});
t("F5",()=>m.rqSummary(m.rq("y ~ g",{y:[1,1,1,2,3,4,5,6],g:["a","a","a","a","b","b","b","b"]})).coefficients);
