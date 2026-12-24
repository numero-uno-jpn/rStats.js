import {N,M,js,t} from "./common.mjs";
for(const a of ["less","greater","two.sided"])for(const T of [[[8,0],[3,7]],[[0,8],[7,3]]]){const f=N.fisherTest(T,{alternative:a});console.log(a,js(T));console.log(t(()=>N.format(f)))}
console.log(N.report(N.fisherTest([[8,0],[3,7]],{alternative:"greater"}),{lang:"ja"}));
