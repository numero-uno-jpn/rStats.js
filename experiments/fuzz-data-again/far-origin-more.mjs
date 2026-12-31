const R=await import(process.argv[2]);R.setWarningHandler?.(()=>{});
let u=77;const rnd=()=>{u=(u*48271)%2147483647;return u/2147483647},g=()=>Math.sqrt(-2*Math.log(rnd()))*Math.cos(2*Math.PI*rnd());
const n=120,a=Array.from({length:n},()=>Math.round(g()*100)/100),b=Array.from({length:n},()=>Math.round(g()*100)/100),e=a.map((v,i)=>.5*v-.3*b[i]+.2*v*b[i]);
const y=e.map(v=>v+g()),bin=e.map(v=>rnd()<1/(1+Math.exp(-v))?1:0),o=y.map(v=>v<-.7?"a":v<.7?"b":"c"),w=a.map((_,i)=>.5+(i%5)/4),id=a.map((_,i)=>"s"+i%15),t=e.map(v=>-Math.log(rnd())*Math.exp(-v)),st=a.map(()=>rnd()<.7?1:0),st2=a.map(()=>{const r=rnd();return r<.5?1:r<.8?2:0}),str=a.map((_,i)=>Math.floor(i/4)),vi=a.map(()=>.1+rnd()),pr=e.map(v=>{const p=1/(1+Math.exp(-v-g()/2));return Math.min(.99,Math.max(.01,p))});
const last=(s)=>{let v=typeof s.values==='function'||s.values===undefined?(s.data??s):s.values;if(!Array.isArray(v)&&!ArrayBuffer.isView(v))v=Object.values(v);v=Array.from(v).at(-1);return typeof v==='object'?last(v):v},lastV=(V)=>last(V);
const X=(p,q)=>a.map((v,i)=>[v+p,b[i]+q,(v+p)*(b[i]+q)]);
const D=(p,q)=>({y,bin,o,w,id,t,st,pr,x1:a.map(v=>v+p),x2:b.map(v=>v+q)});
const rowOf=(s)=>{const i=s.rows.findIndex(r=>/x1:x2/.test(r));return[s.values[i][0],s.values[i].find((v,j)=>/^(se\(coef\)|Std\. ?Err(or)?)$/i.test(s.columns[j]))]};
const shape=(o)=>{console.log(Object.keys(o).join(" "));};
const C={
 rma:(p,q)=>{const f=R.rma(y,vi,{mods:X(p,q)});return[last(f.beta),last(f.se),f.tau2]},
 rmaKnha:(p,q)=>{const f=R.rma(y,vi,{mods:X(p,q),test:"knha",method:"ML"});return[last(f.beta),last(f.se),f.tau2]},
 rmaMv:(p,q)=>{const f=R.rmaMv(y,vi,{mods:X(p,q),random:"~ 1 | id",data:{id}});return[last(f.beta),last(f.se)]},
 betareg:(p,q)=>{const f=R.betareg("pr ~ x1 * x2",D(p,q));if(p===0&&!globalThis.b1){globalThis.b1=1;shape(f)}const s=R.betaregSummary(f);if(p===0&&globalThis.b1===1){globalThis.b1=2;console.log(JSON.stringify(s).slice(0,300))}return[s.mean.estimate[3],s.mean.se[3]]},
 coxme:(p,q)=>{const f=R.coxme("Surv(t, st) ~ x1 * x2 + (1 | id)",D(p,q));if(p===0)shape(f);const V=f.vcov??f.variance??f.var;return[last(f.coefficients),Math.sqrt(last(V))]},
 multinom:(p,q)=>{const s=R.multinomSummary(R.multinom("o ~ x1 * x2",D(p,q)));if(p===0)shape(s);return[last(s.coefficients),last(s.se)]},
};
for(const [m,f] of Object.entries(C)){let base;try{base=f(0,0)}catch(e){console.log(m,"BASE",e.message.slice(0,150));continue}
 console.log(m.padEnd(12),base.map(v=>Number(v).toPrecision(6)).join(" "),"|",[[2000,1000],[1e5,1e4],[1e6,1e6]].map(([p,q])=>{try{const r=f(p,q);return `${p}: `+r.map((v,i)=>Math.abs(v/base[i]-1).toExponential(1)).join(" ")}catch(e){return p+": "+e.message.slice(0,60)}}).join(" | "))}
