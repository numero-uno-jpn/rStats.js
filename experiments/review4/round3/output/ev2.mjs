import {L,js,t} from "./common.mjs";
const g=["","b","","b","","b","","b","","b"],v=[1,2,3,4,5,6,7,8,9,10],f=[.2,.4,.3,.5,.35,.6,.4,.75,.5,.7],o=["1","1","2","1","2","3","2","3","1","3"];
for(const [k,m] of Object.entries(L)){const b=m.betareg('f ~ v + I(g == "")',{f,v,g}),p=m.multinom('o ~ v + I(g == "")',{o,v,g});console.log(k,"fit's own row 1",js(m.betaregPredict(b)[0]),"same row as newdata",js(m.betaregPredict(b,{newdata:{v:[1],g:[""]}})),"| multinom",js(m.multinomPredict(p,{type:"probs"})[0]),js(m.multinomPredict(p,{newdata:{v:[1],g:[""]},type:"probs"})))}
