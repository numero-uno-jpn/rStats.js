import {JsEngine} from "/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/src/engines.mjs";
import {makeCase} from "/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/src/cases.mjs";
const [,,fn,a,b]=process.argv;const D="/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/lib/";const e=[new JsEngine(D+"q20.mjs"),new JsEngine(D+"final2.mjs")];
let same=0,dif=[],end=Date.now()+75000,s=+a;for(;s<=+b&&Date.now()<end;s++){const c=makeCase(fn,s);const [x,y]=await Promise.all(e.map(q=>q.run(c).catch(E=>({E:String(E)}))));
 let worst=0,wh="";const F=r=>Object.fromEntries(Object.entries(r).flatMap(([k,v])=>v?.fields?Object.entries(v.fields).map(([f,z])=>[k+" "+f,z]):[[k,v?.error??"-"]]));const X=F(x),Y=F(y);
 for(const k of new Set([...Object.keys(X),...Object.keys(Y)])){const u=X[k],v=Y[k];const d=Object.is(u,v)?0:typeof u==="number"&&typeof v==="number"&&Number.isFinite(u)&&Number.isFinite(v)?Math.abs(u-v)/Math.max(Math.abs(u),Math.abs(v),1e-12):1;if(d>worst){worst=d;wh=`${k}: ${u} -> ${v}`}}
 if(worst<1e-6)same++;else dif.push([s,wh.slice(0,110)]);}
console.log(fn,a,"to",s-1,"same",same,"changed",dif.length);for(const d of dif.slice(0,14))console.log("  ",...d);for(const q of e)await q.stop();process.exit(0);
