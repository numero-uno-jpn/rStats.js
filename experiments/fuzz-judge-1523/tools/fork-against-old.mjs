import {writeFileSync} from "node:fs";
const F=process.env.F+"/src/";const{caseOf}=await import(F+"cases.mjs"),{functions}=await import(F+"functions.mjs"),{REngine,ForkedREngine,endParents}=await import(F+"engines.mjs");
const mode=process.argv[2],sec=+process.argv[3],img="rstats-oracle-amd64:4.6.2-w147b",o={caseSeconds:30,limitMs:90000};
const cmd=["docker","run","--rm","-i","--platform","linux/amd64","-v",process.env.F+":"+process.env.F+":ro","-e","LC_ALL=C.UTF-8","-e","LANGUAGE=en","-e","OPENBLAS_NUM_THREADS=1","--name","fork-cmp","--entrypoint","Rscript",img,"--vanilla"];
const ids=[];for(let j=0;j<60;j++)for(const f of Object.keys(functions))for(let q=0;q<(f==="examples"?14:f==="tests"?6:1);q++)ids.push(f+"#"+(10310000000+j*20+q));
const out={};let i=0,t0;const Es=[0,1,2].map(()=>mode==="fork"?new ForkedREngine({...o,host:"host.docker.internal",command:cmd,every:60}):new REngine({...o,image:img}));
await Promise.all(Es.map(async E=>{await E.start();t0??=performance.now();while(i<ids.length&&performance.now()-t0<sec*1000){const id=ids[i++];const a=await E.run(caseOf(id));for(const s of Object.values(a))delete s.ms;out[id]=JSON.stringify(a,(k,v)=>typeof v==="number"&&!Number.isFinite(v)?String(v):v)}}));
writeFileSync(`${process.env.T}/fork/C${mode}.json`,JSON.stringify(out));console.log(mode,Object.keys(out).length,"件 起動 (合計 s)",Es.map(e=>(e.startMs/1000).toFixed(1)).join(" "));for(const E of Es)await E.stop();endParents();setTimeout(()=>process.exit(0),1500);
