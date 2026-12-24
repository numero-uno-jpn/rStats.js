import * as N from '../lib/new.mjs'; import * as O from '../lib/old.mjs';
// calls: xs.map(fn) for every exported function; new throws where old didn't
const xs=[1,2,3,4,5.5];
const strs=['a','b'];
let c=0;
for(const [k,f] of Object.entries(N)){ if(typeof f!=='function'||!O[k])continue;
 if(/^class/.test(f.toString()))continue;
 for(const [nm,arr] of [['num',xs],['arrs',[[1,2,3,5],[2,4,4,9]]],['f64',Float64Array.from(xs)]]){
  let a,b,ea,eb; try{b=arr.map(O[k])}catch(e){eb=e} try{a=arr.map(f)}catch(e){ea=e}
  if(ea&&!eb) console.log(k,nm,'NEW THROWS',ea.message.slice(0,150));
  else if(!ea&&!eb&&JSON.stringify(a)!==JSON.stringify(b)&&c++<60) console.log(k,nm,'DIFF',JSON.stringify(a)?.slice(0,120),JSON.stringify(b)?.slice(0,120));
 }}
