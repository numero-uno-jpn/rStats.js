// 外れ値 1 点・大きな重みのある lmer を、直す前後と、別の原点とで比べる
import {writeFileSync} from "node:fs";
const A=await import(process.env.T+"/bef27.mjs"),B=await import(process.env.T+"/next.mjs");const k=+process.argv[2],t0=Date.now();
let a=k*7919+17;const u=()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296},N=()=>Math.sqrt(-2*Math.log(1-u()))*Math.cos(6.283185307*u());
const fit=(L,f,d,o)=>{try{const r=L.lmer(f,d,o);return {ll:r.logLik,s:JSON.stringify([r.logLik,r.theta,r.coefficients??r.beta,r.sigma,r.warnings])}}catch(e){return {err:e.message.slice(0,60)}}};
const st={n:0,same:0,solved:0,left:0,broke:0,changed:0,worse:0,agree:0,off:[]};let tA=0,tB=0;const keep=[];
while(Date.now()-t0<48000){const g=4+Math.floor(u()*8),m=3+Math.floor(u()*4),n=g*m,id=[],x=[],y=[],w=[];const far=10**(2+3*u()),sl=u()<.5?0:u();for(let i=0;i<g;i++){const b0=N(),b1=N()*sl;for(let j=0;j<m;j++){id.push("s"+i);const v=+(N()).toFixed(2);x.push(v);y.push(+(b0+(1+b1)*v+N()).toFixed(2));w.push(+(Math.exp(1.5*N())).toPrecision(3))}}
const p=Math.floor(u()*n);x[p]=+(far*(u()<.5?-1:1)+x[p]).toFixed(2);if(u()<.6)w[p]=+(w[p]*10**(1+2*u())).toPrecision(3);if(u()<.3)y[p]=+(y[p]+far*N()).toFixed(2);
const c=[0,1,10,37][Math.floor(u()*4)];const d={x:x.map(v=>+(v+c).toFixed(2)),y,id,w};const o=u()<.6?{weights:"w"}:{};if(u()<.3)o.REML=false;const f="y ~ x + (x | id)";
let q=performance.now();const r=fit(A,f,d,o);tA+=performance.now()-q;q=performance.now();const s=fit(B,f,d,o);tB+=performance.now()-q;st.n++;
if(r.err&&!s.err){st.solved++;let best=-Infinity;for(const h of [3,20,100,500,-50,-300]){const z=fit(B,f,{...d,x:d.x.map(v=>+(v+h).toFixed(2))},o);if(!z.err)best=Math.max(best,z.ll)}if(Math.abs(best-s.ll)<=1e-4*Math.max(1,Math.abs(best)))st.agree++;else st.off.push([s.ll.toFixed(5),best.toFixed(5)].join("/"));keep.push({f,d,o})}
else if(!r.err&&s.err)st.broke++;else if(r.err)st.left+=/converge/.test(s.err)?1:0;else if(r.s===s.s)st.same++;else{st.changed++;if(s.ll<r.ll-1e-6)st.worse++}}
writeFileSync(process.env.T+"/lm/solved."+k,JSON.stringify(keep));console.log(k,JSON.stringify(st),"ms",(tA/st.n).toFixed(1),(tB/st.n).toFixed(1));
