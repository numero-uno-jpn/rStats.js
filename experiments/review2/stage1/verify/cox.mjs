import * as m from "../../stage1/lib/rstats.mjs";
const t=[1,2,2,3,3,4,5,6],x=[5,3,3,4,6,2,2,1],s=[1,1,0,1,1,0,1,1],p=r=>[r.concordance,r.n];
console.log("C1 missing",p(m.concordance(t,[NaN,...s.slice(1)],x)),"dropped",p(m.concordance(t.slice(1),s.slice(1),x.slice(1))));
