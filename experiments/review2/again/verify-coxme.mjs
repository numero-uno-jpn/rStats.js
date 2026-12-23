import * as m from "../stage1/lib/rstats.mjs";
let q=9;const u=()=>{q=(Math.imul(q,1664525)+1013904223)>>>0;return(q+.5)/2**32};const d={time:[],status:[],x:[],x2:[],s:[],g:[]};
for(let i=0;i<60;i++){d.x.push(u()*2);d.x2.push(u());d.s.push(i%2?"a":"b");d.g.push("g"+i%6);d.time.push(-Math.log(u())*Math.exp(-.8*d.x[i]));d.status.push(u()<.8?1:0)}
const o={vfixed:[.3]},a=m.coxmeAnova(m.coxme("Surv(time,status) ~ x + x2 + strata(s) + (1|g)",d,o));console.log(JSON.stringify(a.rows));console.log("direct ~ x + strata(s)",m.coxme("Surv(time,status) ~ x + strata(s) + (1|g)",d,o).loglik,"unstratified",m.coxme("Surv(time,status) ~ x + (1|g)",d,o).loglik);
