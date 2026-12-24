import {L,J} from "./h.mjs";import {profile} from "./b3.mjs";
for(const [x,y,e] of [[[24,11,26,-1,7,4,21,23,9,33,27,10],[21,3,28,34,-34,-14,32,-8,4,7,16,44],.4113],[[13,11,11,17,25,3,10,30],[20,6,10,16,10,7,28,20],.65],[[9,10,25,11,6,19,25,23,21,17,15],[47,24,17,-12,21,5,21,10,20,4,-4],.489]]){
 console.log(profile(x,y).filter(([a,b])=>b>e*.9&&a<e*1.1).map(q=>q.map(z=>+z.toFixed(4)).join(" ")).join(" | "));for(const v of ["old","new"])console.log(v,L[v].ansariTest(x,y,{exact:false,confInt:true}).estimate)}
