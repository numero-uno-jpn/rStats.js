import * as m from "../../stage1/lib/rstats.mjs";
const t=[1,2,3,4,5,6,7,8,9,10],e=[1,1,0,1,0,1,1,1,0,1],x=[[0],[1],[0],[1],[0],[1],[1],[0],[1],[0]];
const r=m.survreg(t,e,x,{cluster:[1,1,2,2,3,3,4,4,5,5]}),q=m.survreg(t,e,x),V=r.var;
console.log("robust seFit",m.survregPredict(r,{seFit:true,newX:[[0],[1]]}).seFit,"plain",m.survregPredict(q,{seFit:true,newX:[[0],[1]]}).seFit,"x'Vx",[Math.sqrt(V[0][0]),Math.sqrt(V[0][0]+2*V[0][1]+V[1][1])]);
const b=m.tmerge({id:[1,2],ft:[10,12]},{id:[1,2],ft:[10,12],st:["pci","cabg"]},{id:"id",ops:{ev:{type:"event",time:"ft",value:"st"}}});console.log("tmerge ev",b.ev,b.warnings);
