// S1: far origins and narrow covariates: x2 = x - c (alias), estimable grid and grid that breaks the relation; nested and empty cells beside them
import {rng} from "./rv.mjs";
const m=await import(process.argv[2]);m.setWarningHandler?.(()=>{});const cnt={};
const add=k=>cnt[k]=(cnt[k]??0)+1;
for(let s=1;s<=20;s++)for(const [c,w] of [[0,5],[2000,5],[45000,3],[45000,.4],[2.46e6,3],[1.7e9,1000],[1.7e9,5]]){const r=rng(s),n=40,d={x:[],x2:[],z:[],f:[],h:[],y:[],t:[],st:[]};
 for(let i=0;i<n;i++){const u=Math.round((r.u()-.5)*2*w*16)/16;d.x.push(c+u);d.x2.push(u);d.z.push(Math.round(r.z()*8)/8);d.f.push(r.pick(["a","b"]));d.h.push(d.f[i]==="a"?r.pick(["p","q"]):"p");d.y.push(u/w+r.z());d.t.push(-Math.log(r.u()));d.st.push(1)}
 d.sum=d.x.map((v,i)=>v+d.z[i]);
 for(const [k,fit] of [["lm",q=>m.lm("y~"+q,d)],["coxph",q=>m.coxph("Surv(t,st)~"+q,d)]])
 for(const [name,q,at,want] of [["diff","f+z+x+x2",{},0],["diff broken","f+z+x+x2",{x2:[w/3]},1],["diff swapped","f+z+x2+x",{},0],["diff swapped broken","f+z+x2+x",{x:[c+w/3]},1],["sum sq","f+z+x+I(x^2)+sum",{},0],["sum sq broken","f+z+x+I(x^2)+sum",{sum:[c+w/2]},1],["cell","f*h+x+I(x^2)",{},2]]){
  let o;try{const g=m.emmSummary(m.emmeans(fit(q),name==="cell"?["f","h"]:"f",{at})).data;const nan=g.emmean.map(Number.isNaN);o=want===2?(nan.join()==="false,false,false,true"?"ok":"BAD "+nan):nan.every(v=>v===!!want)?"ok":"BAD"}catch(e){o="ERR "+e.message.slice(0,50)}
  add([k,name.padEnd(20),c,w,o].join(" "))}}
for(const k of Object.keys(cnt).filter(k=>!k.endsWith(" ok")))console.log(k,cnt[k]);console.log(Object.keys(cnt).filter(k=>k.endsWith(" ok")).length,"kinds ok");
