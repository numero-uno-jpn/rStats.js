import {rng,cmp,attempt} from "./h.mjs";
const [S0,N,mode]=[+process.env.S0||1,+(process.env.N??40),process.env.MODE||"basic"];const lib=process.env.LIB||"new";const only=process.env.SHIFT;
const m=await import("../lib/"+lib+".mjs");m.setWarningHandler?.(()=>{});
const TL=+process.env.TL||48000;setTimeout(()=>process.exit(3),0+TL+8000).unref?.();
export function gen(seed){const r=rng(seed+77);const G=r.pick([6,8,12]),per=r.pick([5,8]);const n=G*per,sd=r.pick([.5,2,8]);const g=[],h=[],x=[],z=[],f=[];for(let i=0;i<n;i++){g.push("g"+i%G);h.push("h"+Math.floor(r.u()*4));x.push(Math.round(r.z()*sd*16)/16);z.push(r.z());f.push(r.pick(["a","b","c"]))}
 const bg=Array.from({length:G},()=>[r.z()*.8,r.z()*.6/sd]),bh=[0,1,2,3].map(()=>r.z()*.6);const w=r.u()<.35?x.map(()=>r.pick([.5,1,2,3])):null,o=r.u()<.3?x.map(()=>r.z()):null;
 const y=x.map((v,i)=>1+.4*v/sd+.3*z[i]+bg[i%G][0]+bg[i%G][1]*v+bh[+h[i][1]]+r.z()*.7/(w?Math.sqrt(w[i]):1)+(o?o[i]:0));
 return {n,G,sd,g,h,x,z,f,y,w,o,re:r.pick(["(x|g)","(x|g)","(x|g)+(1|h)","(1|g)+(1|h)","(1|g/h)"]),fx:r.pick(["x","x+z","x*z","x+I(x^2)","x*f","x*f+z"]),reml:r.u()<.65}}
export function go(d,A,B){const x=d.x.map(v=>v*B+A);const D={y:d.y,x,z:d.z,g:d.g,h:d.h,f:d.f,w:d.w??d.x.map(()=>1),o:d.o??d.x.map(()=>0)};
 const fit=m.lmer("y~"+(d.o?"offset(o)+":"")+d.fx+"+"+d.re,D,{REML:d.reml,...(d.w?{weights:"w"}:{})});const q=/\^2/.test(d.fx)?B*B:/x\*/.test(d.fx)||d.fx==="x"?B:1;const o={sing:fit.singular,rank:fit.messages.filter(v=>/rank/.test(v)).length};if(o.rank)return {rank:1};
 if(mode==="basic"){o.dev=fit.deviance;o.sig=fit.sigma;o.fit=fit.fitted;o.c=[fit.fixef.at(-1)*q,fit.coefTable.stdError.at(-1)*q];
 const sm=attempt(()=>m.lmerSummary(fit));o.satt=typeof sm==="string"?sm:(sm.coefTable?.df??sm.df)?.at?.(-1);const kr=attempt(()=>m.lmerSummary(fit,{ddf:"Kenward-Roger"}));o.kr=typeof kr==="string"?kr:JSON.parse(JSON.stringify(kr.coefTable??kr)).df?.at?.(-1);
 for(const ddf of ["Satterthwaite","Kenward-Roger"])for(const type of [1,2,3]){const a=attempt(()=>m.lmerAnova(fit,{type,ddf}));const cols=t=>[a.F[t],a.denDF[t],a.numDF[t]];o["an"+type+ddf[0]]=typeof a==="string"?a:type===1?a.terms.map((_,t)=>cols(t)):type===2?a.terms.map((t,i)=>i).filter(i=>/x/.test(a.terms[i])).filter(i=>!/\^2/.test(d.fx)||/\^2/.test(a.terms[i])||a.terms[i]==="z").map(cols):cols(a.terms.findIndex(t=>/:|\^2/.test(t))<0?0:a.terms.findIndex(t=>/:|\^2/.test(t)))}
 const at={x:[-1,0,2].map(v=>v*d.sd*B+A)};const by=/f/.test(d.fx)?"x|f":"x";
 for(const mode of ["kenward-roger","satterthwaite"])o["emm"+mode[0]]=attempt(()=>{const g=m.emmeans(fit,by,{at,lmerDf:mode});const s=m.emmSummary(g).data;const c=m.emmSummary(m.contrast(g,"pairwise")).data;return [s.emmean,s.SE,s.df,c.estimate,c.SE,c.df]});
 o.tr=attempt(()=>{const e=m.emmSummary(m.emtrends(fit,/f/.test(d.fx)?"f":"x",{var:"x",at})).data;return [e["x.trend"].map(v=>v*B),e.SE.map(v=>v*B),e.df]});
 o.wald=attempt(()=>{const c=m.confintLmer(fit,{method:"Wald"});return [c.lower.at(-1)*q,c.upper.at(-1)*q]});
 o.pred=attempt(()=>{const p=m.lmerPredict(fit,{newdata:{x:at.x,z:[0,1,-1],f:["a","b","c"],g:["g1","g2","g0"],h:["h1","h2","h0"],o:[0,1,0],w:[1,1,1]},seFit:true});return [p.fit,p.seFit??p.se]});
 o.pred0=attempt(()=>{const p=m.lmerPredict(fit,{reForm:false,seFit:true});return [p.fit,p.seFit??p.se]});
 o.simp=attempt(()=>{const s=m.simulateLmer(fit,{seed:5,nsim:1,useU:true});return s[0]});
 o.simN=attempt(()=>{const nd={x:D.x.slice(0,6),z:D.z.slice(0,6),f:D.f.slice(0,6),g:D.g.slice(0,6),h:D.h.slice(0,6),w:D.w.slice(0,6),o:D.o.slice(0,6)};return m.simulateLmer(fit,{seed:5,nsim:1,newdata:nd,reForm:null})[0]});
 o.ranova=attempt(()=>m.ranova(fit).LRT??null);}
 if(mode==="prof"){const c=attempt(()=>m.confintLmer(fit,{method:"profile"}));if(typeof c==="string")o.e=c;else{const ok=c.names.map((n,i)=>i).filter(i=>/sig0[3-9]|sigma/.test(c.names[i])&&!/x\|g/.test(d.re)||c.names[i]===".sigma"||i===c.names.length-1);o.l=ok.map(i=>c.lower[i]*(i===c.names.length-1?q:1));o.u=ok.map(i=>c.upper[i]*(i===c.names.length-1?q:1))}}
 return o}
const T=Date.now();let c=0;for(let s=S0;s<S0+N&&Date.now()-T<TL;s++){const d=gen(s);c++;const a=attempt(()=>go(d,0,1));if(typeof a==="string"){console.log(s,a);continue}
 for(const [A,B] of (mode==="prof"?[[d.sd*30,1],[45000,1]]:[[d.sd*8,1],[d.sd*60,1],[2000,1],[45000,1],[0,1000],[0,1e-3]])){const b=attempt(()=>go(d,A,B));const z=cmp(a,b,+process.env.TOL||1e-4);if(z.length)console.log(s,A,B,d.fx,d.re,"n"+d.n,"sd"+d.sd,d.reml?"REML":"ML",d.w?"w":"",d.o?"o":"",a.sing?"sing":"",z.map(v=>v[0].replace(/\[.*/,"")).filter((v,i,a)=>a.indexOf(v)===i).join(" "),"|",JSON.stringify(z.slice(0,3)).slice(0,230))}}
console.log("done",c);
