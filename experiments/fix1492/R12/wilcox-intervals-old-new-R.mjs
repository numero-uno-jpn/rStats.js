import {JsEngine} from "/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/src/engines.mjs";
import {makeCase} from "/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/src/cases.mjs";
import {readFileSync} from "node:fs";
import * as F from "/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/src/cases.mjs";
const D="/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/";const e=[new JsEngine(D+"lib/q20.mjs"),new JsEngine(D+"lib/final2.mjs")];
const src=readFileSync(D+"fuzz.mjs","utf8");const lines=readFileSync(D+"out/r5k/wilcoxTest.jsonl","utf8").trim().split("\n").map(l=>JSON.parse(l,(k,v)=>v==="NaN"?NaN:v==="Inf"?Infinity:v==="-Inf"?-Infinity:v));
const byStat=new Map();for(const l of lines){const f=l.steps.test?.fields;if(f)byStat.set(`${f["stat:"]}|${f["p:"]?.toPrecision(8)}|${f["est:"]??f["est:1"]??""}`,f)}
const eq=(u,v)=>Object.is(u,v)||Number.isFinite(u)&&Number.isFinite(v)&&Math.abs(u-v)<=1e-6*Math.max(1e-9,Math.abs(u),Math.abs(v));
let t={n:0,only:0,r:0,oldR:0,newR:0,lost:0,neither:0},odd=[],un=[];
for(let s=601;s<=5600;s++){const c=makeCase("wilcoxTest",s);const [x,y]=await Promise.all(e.map(q=>q.run(c)));const X=x.test?.fields,Y=y.test?.fields;
 if(!X||!Y){if(!!X!==!!Y)odd.push([s,x.test?.error??"値",y.test?.error??"値"]);continue}
 const ch=Object.keys({...X,...Y}).filter(k=>!(X[k]===Y[k]||Object.is(X[k],Y[k])||Number.isFinite(X[k])&&Number.isFinite(Y[k])&&Math.abs(X[k]-Y[k])<=1e-6*Math.max(Math.abs(X[k]),Math.abs(Y[k]))));if(!ch.length)continue;t.n++;
 if(ch.every(k=>/^(lo|hi):/.test(k)))t.only++;else odd.push([s,ch.join()]);
 const key=`${Y["stat:"]}|${Y["p:"]?.toPrecision(8)}|${Y["est:"]??Y["est:1"]??""}`,r=byStat.get(key);
 if(r){t.r++;const o=ch.every(k=>eq(X[k],r[k])),n=ch.every(k=>eq(Y[k],r[k]));if(n)t.newR++;else if(o)t.oldR++;else t.neither++;if(!n)un.push([s,c.args.design,ch.map(k=>`${k} ${X[k]}→${Y[k]} R ${r[k]}`).join("; ")])}
 if([797,852,1094].includes(s))console.log(JSON.stringify(c).slice(0,500),r);}
console.log(t,odd.slice(0,10));for(const u of un)console.log(...u);for(const q of e)await q.stop();process.exit(0);
