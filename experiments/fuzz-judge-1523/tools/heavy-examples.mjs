import {writeFileSync} from "node:fs";
const F=process.env.F+"/src/";const{functions}=await import(F+"functions.mjs"),{caseOf}=await import(F+"cases.mjs"),{EXAMPLES,NAMES}=await import(F+"examples.mjs"),{ForkedREngine,endParents}=await import(F+"engines.mjs");
const cmd=["docker","run","--rm","-i","--platform","linux/amd64","-v",process.env.F+":"+process.env.F+":ro","-e","LC_ALL=C.UTF-8","-e","LANGUAGE=en","-e","OPENBLAS_NUM_THREADS=1","--entrypoint","Rscript","rstats-oracle-amd64:4.6.2-w147b","--vanilla"];
const ms=new Array(EXAMPLES.length).fill(null);let i=0,t0;const Es=[0,1,2,3].map(()=>new ForkedREngine({command:cmd,host:"host.docker.internal",every:150,caseSeconds:20,limitMs:40000}));
await Promise.all(Es.map(async e=>{await e.start();t0??=performance.now();while(i<EXAMPLES.length&&performance.now()-t0<150000){const k=i++;const c={id:"x"+k,fn:"examples",seed:1,frames:{},args:{kind:EXAMPLES[k].fn,i:k,s:12345},quirks:[]};const t=performance.now();await e.run(c);ms[k]=performance.now()-t}await e.stop()}));endParents();
// 例は関数を先に選び、その中から選ぶ: 1 件の見込みの時間 = 関数の中の平均
const by={};EXAMPLES.forEach((c,k)=>{if(ms[k]!=null)(by[c.fn]??=[]).push(ms[k])});const L=Object.entries(by).map(([f,v])=>[f,v.reduce((a,b)=>a+b)/v.length]).sort((a,b)=>b[1]-a[1]);const tot=L.reduce((s,x)=>s+x[1],0);
console.log("測った例",ms.filter(v=>v!=null).length,"/",EXAMPLES.length,"関数",L.length,"/",NAMES.length,"平均",(tot/L.length).toFixed(0),"ms");let c=0;for(const[f,v]of L.slice(0,45)){c+=v;process.stdout.write(f+" "+v.toFixed(0)+" ("+(100*c/tot).toFixed(0)+"%) ")}
writeFileSync(process.env.T+"/fork/heavy.json",JSON.stringify(Object.fromEntries(L)));setTimeout(()=>process.exit(0),800);
