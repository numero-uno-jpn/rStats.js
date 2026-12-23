import {N,O,rng,T,maxrel} from "./h.mjs";
const R=rng(4);const d={y:[],x:[],g:[],b:[],p:[],w:[],z:[]};for(let k=0;k<12;k++){const a=R.n(),b=R.n()*.5;for(let j=0;j<8;j++){const x=Math.round(R.n()*32)/32;d.x.push(x);d.g.push("g"+k);d.z.push(R.n());d.w.push(1+R.i(3));d.y.push(a+.5*x+b*x+R.n());d.b.push(+(R.u()<1/(1+Math.exp(-a-.5*x-b*x))));d.p.push(Math.exp(.2*a+.2*x+.4*R.n()))}}
const sh=(c,u=1)=>({...d,x:d.x.map(v=>(v+c)*u)});
const show=(t,f)=>{const r=T(()=>f(N)),o=T(()=>f(O));for(const [n,q] of [["N",r],["O",o]])console.log(t,n,q.err??JSON.stringify(q,(k,v)=>typeof v==='number'?+v.toPrecision(7):v).slice(0,420))};
for(const c of [0,2000]){
show("lmer start "+c,L=>{const f0=L.lmer("y~x+(x|g)",sh(c));const f=L.lmer("y~x+(x|g)",sh(c),{start:f0.theta});const f2=L.lmer("y~x+(x|g)",sh(c),{start:{theta:[1,0,1]}});return [f0,f,f2].map(q=>[q.REMLcrit,q.fixef[1],q.varCorr[0].sd[1],q.singular])});
show("glmer start "+c,L=>{const f0=L.glmer("b~x+(x|g)",sh(c),{family:"binomial"});const f=L.glmer("b~x+(x|g)",sh(c),{family:"binomial",start:{theta:f0.theta,fixef:f0.fixef}});const f1=L.glmer("b~x+(x|g)",sh(c),{family:"binomial",start:{theta:f0.theta}});return [f0,f,f1].map(q=>[q.logLik,q.fixef[1],q.coefTable.stdError[1],q.varCorr[0].sd[1],q.singular])});
show("boot lmer "+c,L=>{const f=L.lmer("y~x+(x|g)",sh(c));const b=L.bootMerLmer(f,q=>[q.fixef[1],q.sigma,q.varCorr[0].sd[1]],{nsim:3,seed:2,useU:true});return b.t});
show("boot glmer "+c,L=>{const f=L.glmer("b~x+(x|g)",sh(c),{family:"binomial"});const b=L.bootMerGlmer(f,q=>[q.fixef[1],q.coefTable.stdError[1],q.varCorr[0].sd[1]],{nsim:3,seed:2,useU:true});return b.t});
show("nagq0 "+c,L=>{const f=L.glmer("b~x+z+(x|g)",sh(c),{family:"binomial",nAGQ:0});return [f.logLik,f.coefTable.stdError[1],f.vcovFrom,L.glmerAnova(f)]});
show("nagq7 "+c,L=>{const f=L.glmer("b~x+z+(1|g)",sh(c),{family:"binomial",nAGQ:7});return [f.logLik,f.coefTable.stdError[1],f.vcovFrom,f.singular]});
show("glmerAnova "+c,L=>{const f=L.glmer("b~x*z+(x|g)",sh(c),{family:"binomial"});const a=L.glmerAnova(f);return [a.terms,a.sumSq??a.F]});
}
for(const [c,u] of [[0,1],[2000,1],[0,1e5]])show("ctl "+c+" "+u,L=>{const o=[];for(const tol of [1e-4,.1,.5,1,3]){const f=L.lmer("y~x+(x|g)",sh(c,u),{control:{"check.conv.singular":{action:"warning",tol}}});const g=L.glmer("b~x+(x|g)",sh(c,u),{family:"binomial",control:{"check.conv.singular":{action:"warning",tol}}});o.push([tol,f.warnings.some(w=>/singular/.test(w)),g.warnings.some(w=>/singular/.test(w))].join())}return o});
