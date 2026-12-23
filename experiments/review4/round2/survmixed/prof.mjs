process.env.N="0";const L=process.argv[2],s=+process.argv[3],A=+process.argv[4];const q=await import("./lm3.mjs");const m=await import("../lib/"+L+".mjs");m.setWarningHandler?.(()=>{});const d=q.gen(s);
const D={y:d.y,x:d.x.map(v=>v+A*(A<100?d.sd:1)),z:d.z,g:d.g,h:d.h,f:d.f,w:d.w??d.x.map(()=>1),o:d.o??d.x.map(()=>0)};
const T=Date.now();const f=m.lmer("y~"+(d.o?"offset(o)+":"")+d.fx+"+"+d.re,D,{REML:d.reml,...(d.w?{weights:"w"}:{})});const T1=Date.now();
process.stdout.write([L,s,A,d.fx,d.re,"n"+d.n,"sd"+d.sd,d.reml?"REML":"ML",d.w?"w":"",f.singular?"sing":"",f.messages.some(v=>/rank/.test(v))?"RANK":"",(T1-T)+"ms "].join(" "));
try{const c=m.confintLmer(f,{method:"profile"});console.log((Date.now()-T1)+"ms",c.names.map((n,i)=>n+" "+c.lower[i].toPrecision(6)+" "+c.upper[i].toPrecision(6)).join(" | "),c.warnings.length)}catch(e){console.log((Date.now()-T1)+"ms",e.message)}
