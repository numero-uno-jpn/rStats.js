const L={};for(const n of["new","mid","old"]){L[n]=await import(`../lib/${n}.mjs`);L[n].setWarningHandler?.(()=>{})}
const go=(l,o)=>{for(const n of["new","mid","old"]){const t0=Date.now();let z;try{const f=L[n].rmaGlmm({measure:"OR",model:"CM.EL",...o});z=[f.beta.map(v=>+v.toPrecision(8)),f.se.map(v=>+v.toPrecision(6)),"tau2",f.tau2,"ll",f["fit.stats"].ll,"QE",f["QE.Wld"],f["QE.LRT"],f.QEdf]}catch(e){z=["ERR",e.message]}console.log(l,n,...z,Date.now()-t0,"ms")}};
const b={ai:[3,5,9,2,14,0],n1i:[50,60,40,80,50,0],ci:[6,1,4,1,3,5],n2i:[50,60,40,80,50,40]};
go("empty arm",b);go("without it",{ai:b.ai.slice(0,5),n1i:b.n1i.slice(0,5),ci:b.ci.slice(0,5),n2i:b.n2i.slice(0,5)});
// empty arm: moderator separates; x=1 only upper-end tables (sep) + the empty arm at x=1
const e={ai:[3,5,9,2,1,0],n1i:[50,60,40,80,50,0],ci:[6,1,4,1,0,5],n2i:[50,60,40,80,50,40],mods:[0,0,0,0,1,1]};
go("empty arm hides separation",e);
go("empty arm undetermined",{...e,ai:[3,5,9,2,0,0],ci:[6,1,4,1,5,5],n1i:[50,60,40,80,0,0]});
// all ends + empty
go("me+empty",{ai:[1,0,2,0,1,0],n1i:[50,60,40,80,50,0],ci:[0,1,0,1,0,5],n2i:[50,60,40,80,50,40]});
go("me+3empty",{ai:[1,0,2,0,1,0,0,0],n1i:[50,60,40,80,50,0,0,0],ci:[0,1,0,1,0,5,5,5],n2i:[50,60,40,80,50,40,30,20]});
go("drop00F",{ai:[3,5,9,2,14,0],n1i:[50,60,40,80,50,30],ci:[6,1,4,1,3,0],n2i:[50,60,40,80,50,40],drop00:false});
