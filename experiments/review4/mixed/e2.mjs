import {N,O,rng,T} from "./h.mjs";
const R=rng(77);const d={y:[],x:[],g:[],f:[],w:[],z:[],p:[]};for(let k=0;k<10;k++){const a=R.n(),b=R.n()*.4;for(let j=0;j<8;j++){const x=R.n();d.x.push(x);d.g.push("g"+k);d.f.push("abc"[R.i(3)]);d.z.push(R.n());d.w.push(1+R.i(4));d.y.push(a+.5*x+b*x+R.n());d.p.push(Math.exp(.2*a+.2*x+.4*R.n()))}}
const show=(t,f)=>{for(const [n,L] of [["N",N],["O",O]]){const r=T(()=>f(L));console.log(t,n,r.err??JSON.stringify(r,(k,v)=>typeof v==='number'?+v.toPrecision(7):v).slice(0,700))}};
const nd={x:[0,1,2],g:["g0","g1","g2"]};const ndw={...nd,w:[1,4,100]};
show("sim nd no w",L=>L.simulateLmer(L.lmer("y~x+(1|g)",d,{weights:"w"}),{newdata:nd,seed:1,nsim:1,useU:true})[0]);
show("sim nd w",L=>L.simulateLmer(L.lmer("y~x+(1|g)",d,{weights:"w"}),{newdata:ndw,seed:1,nsim:1,useU:true})[0]);
show("sim nd w NaN",L=>L.simulateLmer(L.lmer("y~x+(1|g)",d,{weights:"w"}),{newdata:{...nd,w:[1,NaN,""]},seed:1,nsim:1,useU:true})[0]);
show("sim nd arr w",L=>L.simulateLmer(L.lmer("y~x+(1|g)",d,{weights:d.w}),{newdata:nd,seed:1,nsim:1,useU:true})[0]);
for(const fam of ["Gamma","gaussian","poisson"])show("simG nd no w "+fam,L=>L.simulateGlmer(L.glmer((fam==="poisson"?"q":"p")+"~x+(1|g)",{...d,q:d.p.map(Math.round)},{weights:"w",family:fam,link:"log"}),{newdata:nd,seed:1,nsim:1,useU:true})[0]);
show("simG nd w ",L=>L.simulateGlmer(L.glmer("p~x+(1|g)",d,{weights:"w",family:"Gamma",link:"log"}),{newdata:ndw,seed:1,nsim:1,useU:true})[0]);
// dispersion check by moments
for(const fam of ["Gamma","gaussian","inverse.gaussian"]){const f=N.glmer("p~x+(1|g)",d,{weights:"w",family:fam,link:"log"});const S=N.simulateGlmer(f,{nsim:20000,seed:3,useU:true});const i=d.w.indexOf(4),j=d.w.indexOf(1);for(const k of [i,j]){let m=0,v=0;for(const s of S)m+=s[k];m/=S.length;for(const s of S)v+=(s[k]-m)**2;v/=S.length;const V=fam==="Gamma"?m*m:fam==="gaussian"?1:m**3;console.log(fam,"w",d.w[k],"mean",m.toFixed(4),f.fitted[k].toFixed(4),"phi/w",(v/V).toFixed(5),(f.sigma**2/d.w[k]).toFixed(5))}}
// contests with units, dependent rows
const f0=N.lmer("y~x+z+f+(1|g)",d);
show("contest units",L=>{const f=L.lmer("y~x+z+f+(1|g)",{...d,x:d.x.map(v=>v*1e6)});return ["Satterthwaite","Kenward-Roger"].map(ddf=>{const q=L.lmerContest(f,[[0,1,0,0,0],[0,0,1,0,0]],{ddf,rhs:[1e-7,.1]});return [q.numDF,q.denDF,q.F]})});
show("contest unscaled",L=>{const f=L.lmer("y~x+z+f+(1|g)",d);return ["Satterthwaite","Kenward-Roger"].map(ddf=>{const q=L.lmerContest(f,[[0,1,0,0,0],[0,0,1,0,0]],{ddf,rhs:[.1,.1]});return [q.numDF,q.denDF,q.F]})});
show("contest dep",L=>{const f=L.lmer("y~x+z+f+(1|g)",d);return [[[0,1,0,0,0],[0,2e6,0,0,0]],[[0,1,0,0,0],[0,0,1,0,0],[0,1e5,1e5,0,0]],[[0,1,0,0,0],[0,0,0,0,0]],[[0,1,0,0,0],[0,1,1e-7,0,0]]].map(M=>{const q=L.lmerContest(f,M);return [q.numDF,q.denDF,q.F]})});
// lmerStep comparisons
show("anova start vs step",L=>{const m=L.lmer("y~x+z+f+(1|g)",d);const s=L.lmerStep(m).model;return L.lmerAnova([m,s])});
show("anova start vs step, missing z",L=>{const m=L.lmer("y~x+z+f+(1|g)",{...d,z:d.z.map((v,i)=>i%9?v:NaN)});const s=L.lmerStep(m).model;return [s.nObs,L.lmerAnova([m,s])]});
