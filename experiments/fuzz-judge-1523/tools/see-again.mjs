// see2.mjs <workers> <ids...>: the differences of these cases, several R at once
const F="/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/src/";const{caseOf}=await import(F+"cases.mjs"),{JsEngine,REngine}=await import(F+"engines.mjs"),{compareCase}=await import(F+"compare.mjs");
const{askAgain}=await import(F+"meta.mjs");const ids=process.argv.slice(3);let i=0;
await Promise.all(Array.from({length:+process.argv[2]},async()=>{const js=new JsEngine(process.env.T+"/next.mjs"),r=new REngine({image:"rstats-oracle-amd64:4.6.2-w147b",caseSeconds:30});
while(i<ids.length){const id=ids[i++];let o;try{const c=caseOf(id),[a,b]=await Promise.all([js.run(c),r.run(c)]),v=compareCase(c,a,b);o=`== ${id} ${c.args.kind} [${c.quirks}] ${v.signature??v.status} known ${v.known}\n`;
for(const d of v.diffs.slice(0,5))o+=`   ${d.step} ${d.field} js ${d.js} R ${d.r}\n`;if(v.signature){const q=await askAgain(c,a,r,b);o+="   AGAIN "+(q?.name??"STILL DIFFERENT")+"\n"}if(v.signature&&0)for(const k in a){const w=[a[k]?.warnings,b[k]?.warnings].map(x=>(x??[]).join(" / ").slice(0,160));if(w[0]||w[1])o+=`   warn ${k}: js ${w[0]} | R ${w[1]}\n`}}catch(e){o=id+" "+e.message}console.log(o)}
await js.stop();await r.stop()}));process.exit(0);
