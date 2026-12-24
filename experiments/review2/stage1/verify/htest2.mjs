import * as m from "../../stage1/lib/rstats.mjs";
const x=[2,9,4,7,3,7,6,1,9,9],y=[0,2,0,2,0,1,2,0,2,2];
for(const o of [{},{stdErr:true},{ML:true,stdErr:true}]){const r=m.polyserial(x,y,o);console.log("F1",JSON.stringify(o),r.rho??r,JSON.stringify(r.var),r.warnings)}
// two-step likelihood by hand: thresholds from the margins, x standardised
const mx=m.mean(x),n=x.length,s=m.sd(x),z=x.map(v=>(v-mx)/s),c=[-Infinity,m.qnorm(4/n),m.qnorm(5/n),Infinity];
const ll=r=>z.reduce((a,v,i)=>a+Math.log(m.pnorm((c[y[i]+1]-r*v)/Math.sqrt(1-r*r))-m.pnorm((c[y[i]]-r*v)/Math.sqrt(1-r*r))),0);
for(const r of [.8,.9,.93,.95,.99])console.log("ll",r,ll(r));
