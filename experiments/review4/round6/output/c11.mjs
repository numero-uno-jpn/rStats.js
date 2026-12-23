const L={};for(const k of ["old","mid","new"]){L[k]=await import("../lib/"+k+".mjs");L[k].setWarningHandler?.(()=>{})}
let s=(+process.argv[2]||1)*7919+3,N=+process.argv[3]||300;const u=()=>(s=(s*48271)%2147483647)/2147483647,z=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(6.283185307*u());
const pick=a=>a[Math.floor(u()*a.length)];const stat={};const cl=(a,b,t=1e-6)=>Math.abs(a-b)<=t*Math.max(Math.abs(a),Math.abs(b),1e-6);
const preds=[["I(M - pre)",(d,i)=>d.M[i]-d.pre[i]],["I(pre - M)",(d,i)=>d.pre[i]-d.M[i]],["I(M * P)",(d,i)=>d.M[i]*d.P[i]],["log(P)",(d,i)=>Math.log(d.P[i])],["log(P/Q)",(d,i)=>Math.log(d.P[i]/d.Q[i])],["I(M/10)",(d,i)=>d.M[i]/10],["scale(M)",null],["I(M - W)",(d,i)=>d.M[i]-d.W[i]],["I(M + 2 * C)",(d,i)=>d.M[i]+2*d.C[i]]];
const covs=["pre","C","log(Q)","sqrt(P)","I(C - pre)","G","factor(K)","@:C","@:G","C*pre","G*C","M","exp(C)","I(W^2)","W:C","W:G","log(A)","I(A > 50)","@:W:C","M:C"];
for(let it=0;it<N;it++){const n=70,I=[...Array(n).keys()],d={M:I.map(z),pre:I.map(z),C:I.map(()=>2+z()),W:I.map(()=>3+z()),P:I.map(()=>Math.exp(.4*z())),Q:I.map(()=>Math.exp(.4*z())),A:I.map(()=>Math.round(50+12*z())),K:I.map(()=>1+Math.floor(3*u())),G:I.map(()=>"abc"[Math.floor(u()*3)]),w:I.map(()=>1+Math.floor(3*u()))};
 d.Y=I.map(i=>d.M[i]*.4+.2*d.M[i]*d.W[i]+d.P[i]+.3*d.C[i]+z());const kind=u()<.3;if(kind)d.Y=d.Y.map(v=>+(v>3+z()));
 const [p,f]=pick(preds);if(f)d.mm=I.map(i=>f(d,i));else{const m=d.M.reduce((a,b)=>a+b)/n,sd=Math.sqrt(d.M.reduce((a,b)=>a+(b-m)**2,0)/(n-1));d.mm=d.M.map(v=>(v-m)/sd)}
 const cs=[...new Set(Array.from({length:Math.floor(u()*4)},()=>pick(covs)))];const t=[p==="W"?"":"@ * W",...cs].map(x=>[u(),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]).join(" + ");const w=u()<.3?{weights:d.w}:{};const rob=u()<.3?"HC3":false;
 const run=(l,x,jn)=>{try{const F="Y ~ "+t.replaceAll("@",x);const fit=kind?l.glm(F,d,{family:"binomial",...w}):l.lm(F,d,w);const o={pred:x,modx:"W",robust:rob};return jn?l.johnsonNeyman(fit,d,o).bounds:(r=>[...r.estimate,...r.se,...r.p])(l.simSlopes(fit,d,{...o,johnsonNeyman:false}))}catch(e){return "E:"+e.message.slice(0,170)}};
 const g=run(L.new,p),h=run(L.new,"mm"),o=run(L.old,p),md=run(L.mid,p),j=run(L.new,p,1),jh=run(L.new,"mm",1);
 const eq=(a,b)=>typeof a!=="string"&&typeof b!=="string"&&a.every((v,i)=>cl(v,b[i],1e-5)||(!Number.isFinite(v)&&v===b[i]));
 let k=typeof g==="string"?(typeof h==="string"?"bothE":"E"):typeof h==="string"?"colE":eq(g,h)?(eq(j,jh)||typeof j===typeof jh&&typeof j==="string"?"ok":"JNDIFF"):"DIFF";
 if(k==="ok"&&typeof o!=="string"&&!eq(g,o))k="ok-oldwrong";if(k==="ok"&&JSON.stringify(g)!==JSON.stringify(o))k="ok-oldbits";
 stat[k]=(stat[k]||0)+1;if(!/^ok|both/.test(k))console.log(k,"|",p,"|",t,kind?"bin":"lm",JSON.stringify(w)==="{}"?"":"w","|",typeof g==="string"?g:g.slice(0,3),"col",typeof h==="string"?h:h.slice(0,3),"old",typeof o==="string"?o.slice(0,60):o.slice(0,2),"mid",typeof md==="string"?md.slice(0,60):md.slice(0,2));
}
console.log(stat);
