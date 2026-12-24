import {L,run,rng,norm,J,S} from "./h.mjs";
const r=rng(3);
for(const v of ["new","mid","old"]){const m=L[v];const P=(n,f,k=200)=>console.log(v,n,S(run(f),k));
 // given levels, "" in newdata
 const d={t:["u","","v","u","v","u","v","u"],y:[1,2,3.5,1.2,3.9,.7,4.1,1.4],x:[1,2,3,4,5,6,7,8.5]};
 const f=run(()=>m.lm("y~t+x",d,{levels:{t:["u","v"]}}));P("given lm",()=>f.coefficients);P(" pred",()=>m.predict(f,{t:["","u"],x:[1,1]}).fit);P(" pred null",()=>m.predict(f,{t:[null,"u"],x:[1,1]}).fit);
 // sizes
 const g6=[.17,.17,.17,.17,.17,.17];
 P("strat6",()=>m.powerStratify({n:146,timeUnit:1.25,gVec:g6,PVec:g6.map(()=>.5),HR:1/1.91,lambda0Vec:g6.map(()=>1),powerInit:.8,alpha:.05,rr:0,...{}}));
 // icc, ROC
 P("smoothRoc",()=>{const q=m.roc([0,0,0,1,1,1,0,1],[1,2,3,2.5,4,5,3.5,1.5]);return m.smoothRoc(q).auc});
 // Float32 etc in dataframe
 P("typed '' mixing",()=>m.lm("y~x",{y:Float32Array.from(d.y),x:Int16Array.from(d.x)}).coefficients);
}
const sg=["../lib/src/htest/sampleSizeExtra.ts"];
