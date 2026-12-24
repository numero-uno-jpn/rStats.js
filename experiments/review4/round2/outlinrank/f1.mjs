import {L,run,rng,norm,J,S} from "./h.mjs";const m=L.new,o=L.old;const r=rng(4);let bad=0,n=0,filledSideBad=0,k0s={};
for(let it=0;it<400;it++){const k=4+Math.floor(r()*12);const se=Array.from({length:k},()=>+(0.05+r()*.8).toFixed(2));const te=se.map(s=>+(.3+norm(r)*s+(it%3-1)*1.5*s*r()).toFixed(2));
 const M=m.metagen(te,se),O=o.metagen(te,se);const a=run(()=>m.trimfill(M)),b=run(()=>o.trimfill(O));if(typeof a==="string"){console.log(a);continue}
 n++;k0s[a.k0]=(k0s[a.k0]??0)+1;
 if(J([a.TE,a.seTE,a.k0,a.filled])!==J([b.TE,b.seTE,b.k0,b.filled])||a.side===b.side){bad++;if(bad<4)console.log(J([a.side,b.side,a.k0,b.k0]))}
 const pooled=a.meta.TEcommon??a.meta.TE_common??a.meta.common?.TE;
 for(const side of ["left","right"]){const q=m.trimfill(M,{side});const orig=q.TE.filter((_,i)=>!q.filled[i]);const f=q.TE.filter((_,i)=>q.filled[i]);if(f.length){const mean=orig.reduce((p,c)=>p+c)/orig.length;const ok=side==="left"?Math.max(...f)<Math.max(...orig)&&f.every(v=>v<=[...orig].sort((x,y)=>x-y)[k-f.length]):f.every(v=>v>=[...orig].sort((x,y)=>x-y)[f.length-1]);if(!ok)filledSideBad++}
  if(side===a.side&&J(q.TE)!==J(a.TE))console.log("default differs");
  const mir=m.trimfill(m.metagen(te.map(v=>-v),se),{side:side==="left"?"right":"left"});if(J(mir.TE.map(v=>-v))!==J(q.TE))console.log("mirror",it,J(mir.TE),J(q.TE));
  const op=o.trimfill(O,{side:side==="left"?"right":"left"});if(J(op.TE)!==J(q.TE))console.log("vs old opposite differs");}
}
console.log({n,bad,filledSideBad,k0s});
const M=m.metagen([1.2,.9,.8,.5,.3,.35,.31],[.6,.5,.4,.3,.1,.12,.11]);const t=m.trimfill(M);console.log(t.side,t.k0,t.TE);
for(const l of ["En","Ja","De","Es","Fr","Ko","Pt","Zh"])console.log(l,m.format(t,{locale:m["locale"+l]()}).split("\n").filter(z=>/trim|トリム|剪补|트림/i.test(z)).join("|"));
console.log(Object.keys(m).filter(k=>/funnel/i.test(k)));const fd=run(()=>m.funnelData(t));console.log(S(fd,500));const fd2=run(()=>m.funnelData(t.meta));console.log(S(fd2,300));
