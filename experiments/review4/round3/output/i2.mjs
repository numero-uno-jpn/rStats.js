import {L,N,O,M,js,t,u,z,short,seed} from "./common.mjs";
const v=[1,2,3,4,7],mp=new Map([["a",v]]),ob={a:v};
for(const f of ["tTest","wilcoxTest","shapiroTest","mean","sd"])for(const [k,m] of Object.entries(L))console.log(f,k,"Map.forEach",short(js(t(()=>m[f](v,"a",mp)?.pValue??m[f](v,"a",mp))),160),"| mapValues",short(js(t(()=>m[f](v,"a",ob)?.pValue??m[f](v,"a",ob))),110),"| map",short(js(t(()=>m[f](v,0,[v])?.pValue??m[f](v,0,[v]))),110));
// stray arguments
const x=[1,2,3,4,5.5],y=[2,1,4,3,6];
const S=[["mean",[x,0,[x]]],["mean",[x,0,[y]]],["mean",[NaN,0,[NaN]]],["pnorm",[1,5,[1,2]]],["pnorm",[1,1,[0,1]]],["pnorm",[NaN,1,[0,NaN]]],["pnorm",[1,1,Float64Array.from([0,1])]],["pnorm",[1,1,Float32Array.from([0,1])]],["pnorm",[.1,1,Float32Array.from([0,.1])]],["cor",[x,y,0,[x]]],["cor",[x,y,1]],["tTest",[x,y,0,[x]]],["tTest",[x,y,"less"]],["lm",[x,y,1,[x]]],["pnorm",[1,true,{true:1}]],["pnorm",[1,"1",[0,1]]],["frdAllPairsConoverTest",[[[1,2,3],[2,1,3],[1,3,2],[1,2,3]],0,[1]]],["kendallW",[[[1,2,3],[2,1,3]],1,[1]]]];
for(const [f,a] of S)console.log(f,short(js(a),70),Object.entries(L).map(([k,m])=>k+": "+short(js(t(()=>m[f](...a))),120)).join(" | "));
