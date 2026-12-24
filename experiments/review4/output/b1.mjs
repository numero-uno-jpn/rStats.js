import {N} from './h.mjs'; import {out} from './ex.mjs'; import fs from 'fs';
const src=fs.readFileSync('./ex.mjs','utf8').match(/function run[\s\S]*?return caps;}/)[0]; const run=new Function('return '+src)();
const NA=["coefNames","fixefNames","parameterNames","names","estimateNames","xNames","studlab","labels","levels","groups","medianRows","rowNames","values","strata","strataLevels"];
const s=fs.readFileSync('../lib/src/format/rows.ts','utf8');const set=w=>new Set(w.split(' '));
const COEF=set([...s.match(/COEFFICIENT = set\(([\s\S]*?)\);/)[1].matchAll(/"([^"]*)"/g)].map(m=>m[1]).join('')),GROUP=set(s.match(/GROUP = set\("(.*?)"/)[1]);
const seen=new Map();
function walk(v,f,path,d){if(!v||typeof v!=='object'||d>3||ArrayBuffer.isView(v))return;if(Array.isArray(v)){if(v[0]&&typeof v[0]==='object')walk(v[0],f,path+'[]',d+1);return;}
 for(const n of NA){const a=v[n];if(!Array.isArray(a)||!a.length||typeof a[0]!=='string')continue;const S=n==='levels'||n==='groups'?GROUP:/Names|^names$/.test(n)?COEF:null;if(!S)continue;
  const ks=Object.keys(v).filter(k=>S.has(k)&&v[k]&&typeof v[k]==='object'&&typeof v[k][0]==='number'&&v[k].length!==a.length).map(k=>k+':'+v[k].length+'/'+a.length);
  if(ks.length){const key=f+' '+path+' '+n+' '+ks.map(k=>k.replace(/:.*/,'')).join(',');if(!seen.has(key))seen.set(key,ks.join(' '));}}
 for(const [k,u] of Object.entries(v))walk(u,f,path+'.'+k,d+1);}
for(const {f,code} of out){let a;try{a=run(N,code)}catch{continue}a.forEach(v=>walk(v,f,'',0));}
for(const [k,v] of seen)console.log(k,'=>',v);
