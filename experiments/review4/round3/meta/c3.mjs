import*as R from"./ref.mjs";const L={};for(const n of["new","mid","old"]){L[n]=await import(`../lib/${n}.mjs`);L[n].setWarningHandler?.(()=>{})}
for(const s of[2,4,8,12,16]){const r=R.rng(s*104729);const k=5+Math.floor(r()*10);const A=[],B=[],C=[],D=[],x=[],g=[];const base=-3+3*r(),tau=2*r();
 for(let i=0;i<k;i++){const n1=10+Math.floor(r()*80),n2=10+Math.floor(r()*80),pl=v=>1/(1+Math.exp(-v)),y=2000+Math.floor(r()*20),gi=Math.floor(r()*3);
 const a=R.binom(r,n1,pl(base+.5+.05*(y-2010)+.4*gi+tau*R.norm(r))),c=R.binom(r,n2,pl(base));A.push(a);B.push(n1-a);C.push(c);D.push(n2-c);x.push(y);g.push("L"+gi)}
 const lv=[...new Set(g)].sort(),T=A.map((a,i)=>R.table(a,B[i],C[i],D[i])),X=x.map((v,i)=>[1,v-2010,...lv.slice(1).map(l=>+(g[i]===l))]);const ll=R.LL(T,X);
 for(const[l,y]of[["raw",x],["c",x.map(v=>v-2010)]])for(const n in L){const t=Date.now();let f;try{f=L[n].rmaGlmm({measure:"OR",model:"CM.EL",ai:A,bi:B,ci:C,di:D,mods:"~ year + g",data:{year:y,g}})}catch(e){console.log(s,l,n,e.message);continue}
  console.log(s,"k",k,l,n,f.beta.map(v=>v.toPrecision(8)).join(" "),"tau",Math.sqrt(f.tau2).toPrecision(8),"ll",f["fit.stats"].ll.toFixed(11),Date.now()-t,"ms");globalThis.F=f;if(l==="c")globalThis.st=[...f.beta,Math.sqrt(f.tau2)]}
 if(st){let z=st;for(let q=0;q<4;q++)z=R.nm(v=>-ll(v.slice(0,-1),Math.abs(v.at(-1))),z,z.map((_,j)=>j===1?.01:.1),600).x;console.log("ref",z.map(v=>v.toPrecision(8)).join(" "),ll(z.slice(0,-1),Math.abs(z.at(-1))).toFixed(11))}}
