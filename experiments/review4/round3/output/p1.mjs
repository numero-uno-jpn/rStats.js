import {L,js,t,u,z} from "./common.mjs";
const n=30,x1=Array.from({length:n},z),x2=Array.from({length:n},z),id=x1.map((_,i)=>"s"+(i%6)),y=x1.map((v,i)=>v+z()*.3);
for(const [k,m] of Object.entries(L)){const f=m.rmaMv(y,y.map(()=>.2),{mods:x1.map((v,i)=>[v,x2[i]]),random:"~ 1 | id",data:{id}}),g=m.rma(y,y.map(()=>.2),{mods:x1.map((v,i)=>[v,x2[i]])});
 for(const nd of [[["",""]],[[null,null]],[["",1]],[[null,1]],[["",""],[1,1]],[[null,null],[1,1]],[[1,1]]])console.log(k,js(nd),"mv",js(t(()=>m.predictRmaMv(f,{newmods:nd}).pred??0)),"rma",js(t(()=>m.predictRma(g,{newmods:nd}).pred)));}
