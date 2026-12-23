import * as N from '../lib/new.mjs';import * as M from '../lib/mid.mjs';import * as O from '../lib/old.mjs';
const x=[3.1,1.2,5.5,2.2,8.1,4.4,6.3,7.9,2.8,5.1,9.4,3.3];
const inputs={num:x,pos:x.map(v=>v+1),mat:x.map((v,i)=>[v,x[(i*5)%12]+i*.1]),tab:[[12,5,7],[3,9,8]],tab2:[[12,5],[3,9]],int:[3,1,5,2,8,4,6,7,2,5,9,3],grp:[[1,2,3.5,4],[2,3,4.1,7],[5,6,7.7,9]],df:{a:x,b:x.map((v,i)=>v*i)},prob:[.01,.2,.5,.04],str:["a","b","a","c"],bool:[true,false,true,true],sc:0.4,sq:[[2,.5],[.5,1]],ts:Array.from({length:48},(_,i)=>i+Math.sin(i)*3)};
const J=v=>{try{return JSON.stringify(v,(k,z)=>typeof z=='function'?undefined:typeof z=='number'?+z.toPrecision(10):z)}catch{return 'X'}};
const run=(L,f,...a)=>{try{N.setSeed?.(1);L.setSeed?.(1);return J(L[f](...a))}catch(e){return 'E:'+e.message.slice(0,150)}};
let n=0,skip=/^set|Seed|write|read|sample|install|^r[A-Z]?[a-z]*$/;
const out={};
import fs from 'node:fs';for(const f of Object.keys(N)){fs.writeFileSync('cb.cur',f);if(/^gamma|^beta|bessel|^p[a-z]|^q[a-z]|^d[a-z]|erf|lgamma|zeta/.test(f))continue; if(typeof N[f]!='function'||/^(write|save)/.test(f)||/^class /.test(Function.prototype.toString.call(N[f])))continue;
 for(const [k,d] of Object.entries(inputs)){const t=Date.now();const a=run(N,f,d);if(Date.now()-t>300)continue; if(a===undefined||a?.startsWith('E:'))continue;n++;
  const c={idx:[d,1,[1,d]],key:[d,"g",{g:d}],map:[d,"g",new Map([["g",d]])],mapn:[d,1,new Map([[1,d]])]};
  for(const [cn,args] of Object.entries(c)){const b=run(N,f,...args);if(b!==a){const o=run(O,f,...args),m=run(M,f,...args);const key=f+' '+cn;(out[key]??=[]).push(k+' | '+b?.slice(0,130)+' | mid '+(m===a?'ok':m?.slice(0,50))+' | old '+(o===a?'ok':o?.slice(0,60)))}}
 }}
console.log(n);
for(const [k,v] of Object.entries(out)) if(v.some(s=>/old ok|mid ok/.test(s))) console.log(k,v.length,v.find(s=>/old ok|mid ok/.test(s)));
console.log(Object.keys(out).filter(k=>!out[k].some(s=>/old ok|mid ok/.test(s))).join(', '))
