import {Worker} from "worker_threads";
const [,,file,from,to,lim="9000",secs="110"]=process.argv;let s=+from;const t0=Date.now();const cnt={};
let W;const mk=()=>{W=new Worker(new URL(file,import.meta.url));};mk();let slow=0;
const ask=s=>new Promise(res=>{let last="";const tm=setTimeout(async()=>{slow++;console.log("TIMEOUT",s,last);await W.terminate();mk();res()},+lim);const h=m=>{if(m.at)last=m.at;if(m.log)console.log(m.log);if(m.c)for(const k in m.c)cnt[k]=(cnt[k]??0)+m.c[k];if(m.done){clearTimeout(tm);W.off("message",h);res()}};W.on("message",h);W.postMessage(s)});
const L=[3,12,45,78,162,195];for(const q of L)await ask(q);while(false&&s<=+to&&Date.now()-t0<+secs*1000)await ask(s++);
console.log("last",s-1,"timeouts",slow,cnt,Date.now()-t0);process.exit();
