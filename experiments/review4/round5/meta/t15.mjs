import {N,M,O,rng,q} from "./h.mjs";
// CS/HCS fixed rho rounded
for(const J of [4,7,8,12]){const u=rng(J),y=[],V=[],lv=[],st=[];for(let i=0;i<6;i++){const e=Array.from({length:J},()=>u.n());const mm=e.reduce((a,b)=>a+b)/J;for(let l=0;l<J;l++){lv.push("L"+(10+l));st.push("s"+i);y.push(+(e[l]-mm+.1*u.n()).toFixed(3));V.push(.02);}}
 for(const struct of["CS","HCS"]){const o={random:"~ lv | st",struct,data:{lv,st}};const f=N.rmaMv(y,V,o);const r4=+f.rho[0].toFixed(4);const a=[];for(const l of[N,M,O]){const g=q(()=>l.rmaMv(y,V,{...o,rho:r4}));a.push(g.err??[g["fit.stats"].REML.ll.toFixed(4),g.beta[0].toFixed(5),g.se[0].toFixed(5)].join(" "));}
  const g3=q(()=>N.rmaMv(y,V,{...o,rho:f.rho[0]}));console.log(J,struct,f.rho[0],f["fit.stats"].REML.ll.toFixed(4),f.beta[0].toFixed(5),f.se[0].toFixed(5),"back exact",g3.err??"ok","rounded",r4,a);}
 const o={random:"~ lv | st",struct:"CS",data:{lv,st}};if(J===7){console.log(q(()=>N.rmaMv(y,V,{...o,rho:-.2}).rho));}}
// GEN 2 columns never together; phi in second term
{const u=rng(3),y=[],V=[],a=[],b=[],st=[],lv=[];for(let i=0;i<16;i++){for(let e=0;e<3;e++){y.push(+u.n().toFixed(2));V.push(.1);a.push(i%2);b.push(1-i%2);st.push("s"+i);lv.push("L"+e);}}
 for(const l of[N,M,O]){const f=l.rmaMv(y,V,{random:"~ 0 + a + b | st",struct:"GEN",data:{a,b,st}});console.log("GEN2",f.tau2,f.rho,f.fixed.rho,f["fit.stats"].REML,f.warnings,JSON.stringify(l.confintRmaMv(f,{rho:1}).random));}}
// UN 5-8 levels, random sparse co-occurrence
for(const J of [5,6,7,8]){const u=rng(J+40),y=[],V=[],lv=[],st=[];const m=J*3;for(let i=0;i<m;i++){const s=new Set([i%J,(i*3+1)%J]);if(u()<.3)s.add(Math.floor(u()*J));for(const l of s){lv.push("L"+l);st.push("s"+i);y.push(+(u.n()*.5).toFixed(3));V.push(.05);}}
 let a=performance.now();const f=q(()=>N.rmaMv(y,V,{random:"~ lv | st",struct:"UN",data:{lv,st}}));const t=performance.now()-a;a=performance.now();const g=q(()=>O.rmaMv(y,V,{random:"~ lv | st",struct:"UN",data:{lv,st}}));console.log("UN",J,y.length,"inert",f.fixed?.rho.filter(Boolean).length,t|0,"ms old",(performance.now()-a)|0,f.err??f["fit.stats"].REML.ll,g.err??g["fit.stats"].REML.ll);
 if(t>15000)break;}
