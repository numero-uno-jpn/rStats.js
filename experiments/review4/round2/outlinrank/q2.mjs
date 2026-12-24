import {L,run,rng,norm,J,S} from "./h.mjs";
const r=rng(6);
for(const v of ["new","mid","old"]){const m=L[v];const bad={};const r=rng(6);let ex;
 for(let it=0;it<24;it++){const n=3+it%5;const x=Array.from({length:n},()=>Math.floor(r()*4)),y=Array.from({length:n},()=>Math.floor(r()*3)+1);
  for(const o of [{paired:true},{paired:true,rmCorrection:true},{},{varEqual:true},{glass:"glass1"}])for(const bootCi of ["stud","perc","basic"]){
   const f=(u)=>run(()=>{m.setSeed(7);const q=m.bootTTOST(x.map(z=>z*u),y.map(z=>z*u),{...o,eqb:1*u,R:199,bootCi});return [q.pValue,q.smd?.estimate,q.smd?.confInt,q.raw?.confInt?.map(z=>z/u)]});
   const a=f(1);for(const u of [.1,1/3,1e-5,1e4]){const b=f(u);if(J(a).replace(/(\.\d{5})\d+/g,"$1")!==J(b).replace(/(\.\d{5})\d+/g,"$1")){const A=JSON.stringify(a).match(/-?\d+\.?\d*(e-?\d+)?|null/g)??[],B=JSON.stringify(b).match(/-?\d+\.?\d*(e-?\d+)?|null/g)??[];if(A.length===B.length&&A.every((z,i)=>z===B[i]||Math.abs(z-B[i])<1e-6*(1+Math.abs(z))))continue;const k=J(o)+bootCi;bad[k]=(bad[k]??0)+1;ex??=J([o,bootCi,u,x,y,a,b])}}}}
 console.log(v,bad,ex)}
// tTOST over units and small n
for(const v of ["new","mid","old"]){const m=L[v];const r=rng(9);let bad=0,ex=[];for(let it=0;it<400;it++){const n=3+it%3,n2=3+(it>>2)%3;const x=Array.from({length:n},()=>Math.floor(r()*4)),y=Array.from({length:n2},()=>it%2?2:Math.floor(r()*3));for(const o of [{},{varEqual:true},{biasCorrection:false},{smdCi:"t"},{smdCi:"goulet"}]){const f=u=>run(()=>{const q=m.tTOST(x.map(z=>z*u),y.map(z=>z*u),{eqb:u,...o});return [q.pValue,q.smd.estimate,q.smd.se,q.smd.confInt,q.smd.df]});const a=f(1);for(const u of [.1,1/3,1e-4]){const b=f(u);if(typeof a==="string"||typeof b==="string"){if(typeof a!==typeof b){bad++;ex.push(J([o,u,x,y,a,b]))}continue}const A=a.flat(),B=b.flat();if(!A.every((z,i)=>Number.isNaN(z)&&Number.isNaN(B[i])||z===B[i]||Math.abs(z-B[i])<1e-6*(1+Math.abs(z)))){bad++;ex.push(J([o,u,x,y,a,b]))}}}}console.log(v,"tTOST",bad,ex.slice(0,3))}
// tolerance strata
const m=L.new;const p=(s,k)=>m.powerStratify(200,1.25,Array(k).fill(s),Array(k).fill(.5),.6,Array(k).fill(1));console.log("100 strata: each .0055",p(.0055,100),"each .01",p(.01,100),"each .0149",p(.0149,100));
