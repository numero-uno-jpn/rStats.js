const N=await import("../lib/new.mjs"),O=await import("../lib/old.mjs");N.setWarningHandler?.(()=>{});O.setWarningHandler?.(()=>{});
let s=5;const u=()=>(s=(s*48271)%2147483647)/2147483647,pick=a=>a[Math.floor(u()*a.length)];const c={};const ex=[];const T=Date.now();
while(Date.now()-T<20000){const p1=pick([0,.01,.1,.5,.9,1,u()]),p2=pick([0,.02,.3,.5,.95,1,u()]),alternative=pick(["two.sided","one.sided"]),strict=pick([true,false]);const w=pick(["n","sigLevel","power"]);
const o={p1,p2,alternative,strict,n:pick([2,5,20,100,5000]),sigLevel:pick([.05,.01,.2]),power:pick([.1,.5,.8,.99,u()])};o[w]=null;if(w!=="sigLevel")0;if(w==="n")delete o.n;if(w==="power")delete o.power;let r,q;const g=M=>{try{return M.powerPropTest(o)}catch(e){return{e:e.message}}};r=g(N);q=g(O);
const same=r.e===q.e&&r[w]===q[w];c[w+(r.e?" err":" ok")+(same?" same":" DIFF")]=(c[w+(r.e?" err":" ok")+(same?" same":" DIFF")]??0)+1;if(!same&&ex.length<8)ex.push([JSON.stringify(o),r.e??r[w],q.e??q[w]].join(" | "));
if(!r.e&&w!=="power"){const oo={...o,[w]:r[w]};delete oo.power;let b;try{b=N.powerPropTest(oo).power}catch(e){c["X "+e.message.slice(0,80)]=(c["X "+e.message.slice(0,80)]??0)+1;if(ex.length<16)ex.push("X "+JSON.stringify(o)+r[w]+" old "+q[w]);continue};if(Math.abs(b-o.power)>1e-3){c["bad "+w]=(c["bad "+w]??0)+1;if(ex.length<16)ex.push("BAD "+JSON.stringify(o)+" "+r[w]+" "+b+" old "+q[w])}}
if(r.e)c["E "+r.e.slice(0,90)]=(c["E "+r.e.slice(0,90)]??0)+1}
console.log(c,ex.join("\n"));
