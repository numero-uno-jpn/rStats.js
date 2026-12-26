import * as N from "../n8/multi.mjs"; import * as O from "../n8/fixed.mjs";
let r=+process.argv[2]*104729+1;const u=()=>(r=(r*16807)%2147483647)/2147483647,g=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(2*Math.PI*u());
const T={};const c={n:0,mWarn:0,glmFine:0,glmLower:0,mFineGlmWarn:0,devDiff:0},ex=[];const t0=Date.now();
while(Date.now()-t0<20000){const n=6+Math.floor(u()*40);const x=Array.from({length:n},()=>+(5+2*g()).toFixed(2));const lv=Math.floor(u()*6);if(lv)x[0]=10**lv;const y=x.map(v=>"AB"[+(u()<1/(1+Math.exp(-(v-5)*.6)))]);if(new Set(y).size<2)continue;
 const f=["~ I(x^2)","~ x","~ x + I(x^2)"][c.n++%3];let a,b;
 try{a=N.multinom("y "+f,{x,y});b=O.glm("z "+f,{x,z:y.map(v=>+(v==="B"))},{family:"binomial"});}catch{continue;}
 const w=b.warnings.length>0||b.converged===false;
 if(a.warnings.length){c.mWarn++;if(!w){c.glmFine++;ex.push([f,x,y.join(""),a.deviance,b.deviance]);}if(b.deviance<a.deviance-1e-3)c.glmLower++;}
 else{if(w)c.mFineGlmWarn++;const dd=b.deviance-a.deviance;const kk=lv+f;T[kk]??=[0,0,0];T[kk][0]++;if(dd>1e-6)T[kk][1]++;if(dd>1)T[kk][2]++;if(Math.abs(dd)>1e-6){c.devDiff++;if(dd<0)c.glmBetter=(c.glmBetter??0)+1;else{c.glmWorse=(c.glmWorse??0)+1;if(dd>1e-2)c.worse01=(c.worse01??0)+1;}ex.push([dd,f,x,y.join(""),a.deviance,b.deviance,b.warnings,b.converged]);}}}
console.log(JSON.stringify(T));