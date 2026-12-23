import*as R from"./ref.mjs";const L={};for(const n of["new","mid","old"]){L[n]=await import(`../lib/${n}.mjs`);L[n].setWarningHandler?.(()=>{})}
const T0=Date.now(),cnt={n:0,above:0,aboveMid:0,aboveOld:0,nan:0,lbdiff:0};let s,time={new:0,mid:0,old:0};
for(s=+process.argv[2];Date.now()-T0<50000;s++){const r=R.rng(s*7717);const J=3,N=6+Math.floor(r()*10),id=[],inn=[],v=[],y=[];const rh=r(),sc=[1,1,1].map(()=>.2+r());
 for(let i=0;i<N;i++){const a=R.norm(r);for(let j=0;j<J;j++){if(r()<.1)continue;id.push("i"+i);inn.push("L"+j);const vv=.03+.15*r();v.push(vv);y.push(.3+sc[j]*(Math.sqrt(rh)*a+Math.sqrt(1-rh)*R.norm(r))+Math.sqrt(vv)*R.norm(r))}}
 const o={random:"~ inn | id",struct:"UN",data:{id,inn}};const c=Math.floor(r()*3)+1;const out={};
 for(const n in L){const t=Date.now();try{const f=L[n].rmaMv(y,v,o),steps=[-.8,-.4,0,.4,.8];const p=L[n].profileRmaMv(f,{rho:c,steps});out[n]={d:p.ll.map(z=>z-p.llMax),f,ci:Date.now()-T0<50000?L[n].confintRmaMv(f,{rho:c}).random[0]:{}}}catch(e){out[n]={e:e.message,d:[]}}time[n]+=Date.now()-t}
 cnt.n++;if(out.new.d.some(z=>z>1e-5)){cnt.above++;if(cnt.above<6)console.log("ABOVE",s,"N",N,"rho",c,out.new.f?.rho,out.new.d.map(z=>+z.toFixed(4)).join(" "),"ci new",out.new.ci["ci.lb"],out.new.ci["ci.ub"],"old",out.old.ci?.["ci.lb"],out.old.ci?.["ci.ub"],"old d",out.old.d.map(z=>+z.toFixed(4)).join(" "))}
 if(out.mid.d.some(z=>z>1e-5))cnt.aboveMid++;if(out.old.d.some(z=>z>1e-5)&&!out.new.d.some(z=>z>1e-5))cnt.aboveOld++;if(out.new.d.some(Number.isNaN))cnt.nan++;
 if(out.new.ci&&out.old.ci&&Math.abs(out.new.ci["ci.lb"]-out.old.ci["ci.lb"])>.05)cnt.lbdiff++}
console.log(cnt,"last",s,time)
