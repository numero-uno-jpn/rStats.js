import * as m from "../stage1/lib/rstats.mjs";
const o=[0,1,-1,.5,-.5,.2],day=[],g=[],f=[],y=[];for(let i=0;i<24;i++){const k=Math.floor(i/4);day.push(i%4);g.push("g"+k);f.push("pqr"[i%3]);y.push(2+1.5*(i%4)+(i%3)*.4+o[k]+Math.sin(7*i)*.6)}
for(const s of [0,2000,10000,20000,45000]){const d={y,x:day.map(v=>v+s),f,g},fit=m.lmer("y ~ x + f + (1|g)",d);const a=m.lmerAnova(fit),b=m.lmerAnova(fit,{type:"II"});console.log("shift",s,"III",JSON.stringify(a.rows??a.table??a).slice(0,230),"| II",JSON.stringify(b.rows??b.table??b).slice(0,130))}
