import {N,M,O,T} from './c.mjs';
import * as NN from '../lib/new.mjs';
const run=(L,f,col)=>{const o=[];col.forEach((...z)=>{const a=T(()=>L[f](...z));o.push(a?.err?"ERR "+a.err.slice(0,70):a?.pValue??a?.estimate??a)});return JSON.stringify(o)};
console.log("Set of numbers");for(const f of ["poissonTest","pnorm","qnorm","gamma","median","mean","dnorm","ptukey","digamma","pexp","factorial","pchisq","pt"])console.log(f,"N",run(N,f,new Set([1,2])),"M",run(M,f,new Set([1,2])),"O",run(O,f,new Set([1,2])));
const a=[1.2,3.4,2.2,5.1,4.4,3.9,2.8],b=[2.1,3.3,4.7,1.9,3.8,2.6];
for(const f of ["bartlettTest"])console.log(f,"N",run(N,f,new Set([[a,b],[b,a]])),"M",run(M,f,new Set([[a,b],[b,a]])),"O",run(O,f,new Set([[a,b],[b,a]])));
for(const f of ["tTest","wilcoxTest","kruskalTest"]){const s=new Set([a,b]);console.log(f,"N",run(N,f,s),"O",run(O,f,s))}
let out=[];for(const nm of Object.keys(N)){if(typeof N[nm]!="function"||typeof O[nm]!="function"||/fisher|setSeed|RNG|^set|sample/i.test(nm))continue;const mk=()=>new Set([2,3]);let n,o;try{n=run(N,nm,mk());o=run(O,nm,mk())}catch{continue}const base=JSON.stringify([2,3].map(v=>{const z=T(()=>N[nm](v));return z?.err?"ERR "+z.err.slice(0,70):z?.pValue??z?.estimate??z}));if(n.includes("ERR")&&!o.includes("ERR")&&o==base&&!base.includes("ERR"))out.push(nm)}
console.log("Set of numbers: right in old, error now:",out.length,out.join(" "));
