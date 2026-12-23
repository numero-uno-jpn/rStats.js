import * as m from "../stage1/lib/rstats.mjs";
const I=Infinity,C=[[1,.5],[.5,1]],x=Array.from({length:30},(_,i)=>i),j=v=>JSON.stringify(v);
console.log("loess symmetric",j(m.loess(x,x.map(i=>i%7===3?50:5),{family:"symmetric",degree:0,span:.6}).fitted.slice(0,6)),"iterations 3",j(m.loess(x,x.map(i=>i%7===3?50:5),{family:"symmetric",degree:0,span:.6,iterations:3}).fitted.slice(0,6)));
for(const s of [1e-3,1e-6,1e-8,1e-9,1e-12])console.log("qmvnorm sd",s,j(m.qmvnorm(.95,{sigma:[[s*s]]})),"expected",1.959964*s);
console.log("pmvt df .5",j(m.pmvt([-I,-I],[0,0],.5,{corr:C})),"expected 0.3333; df 2",j(m.pmvt([-I,-I],[0,0],2,{corr:C})));
console.log("pbirthday",m.pbirthday(2e5,{classes:1e13}),"expected 0.0019980; n=9e4",m.pbirthday(9e4,{classes:1e13}));
