import * as m from "../stage1/lib/rstats.mjs";
const M=x=>x.reduce((p,q)=>p+q,0)/x.length,S=(x,u)=>x.reduce((p,q)=>p+(q-u)**2,0)/(x.length-1);
for(const [sc,s1,n0,n1] of [[1,1,400,400],[3,1,400,400],[1,3,400,400],[3,1,800,400]]){m.setSeed(1);const A=[];let v=0,c=0,de=0;for(let r=0;r<3000;r++){const a=m.rnorm(n0,0,sc),b=m.rnorm(n1,1,s1),ma=M(a),mb=M(b);A.push(m.pnorm((mb-ma)/Math.sqrt(S(a,ma)+S(b,mb))));if(r<20){const R=m.roc([...a.map(()=>0),...b.map(()=>1)],[...a,...b],{direction:"<"}),val=o=>o.value??o.var??o.variance??o;v+=val(m.varRoc(R,{method:"obuchowski"}))/20;c+=val(m.covRoc(R,R,{method:"obuchowski"}))/20;de+=val(m.varRoc(R))/20}}
const u=M(A);console.log(`sd controls ${sc} cases ${s1} n ${n0}/${n1}: varRoc obuchowski ${v} covRoc self ${c} delong ${de} simulated ${S(A,u)}`)}
