import {N,M,O,rng,cmp3,flat} from "./h.mjs";
const T={};let t0=Date.now();
for(let s=1;s<=150&&Date.now()-t0<50000;s++){const r=rng(s),n=r.int(12,60);
const x=Array.from({length:n},()=>r.z()),z=Array.from({length:n},()=>r.u()*10),g=Array.from({length:n},()=>r.pick(["a","b","c"])),w=Array.from({length:n},()=>r.pick([1,2,0.5,3]));
const y=x.map((v,i)=>3+v+.3*z[i]+(g[i]=="b"?1:0)+r.z()*(1+.1*z[i]));const d={y,x,z,g,w};
const f=r.pick(["y ~ x","y ~ x + z","y ~ x * g","y ~ g","y ~ 0 + x","y ~ 0 + g","y ~ x + I(x^2)","y ~ x * z","y ~ 1","y ~ 0 + g + x"]);const wt=r.u()<.4?{weights:w}:{};const tau=r.pick([.5,.25,.75,.1,.9,.37]);
const lab=s+" "+f+" tau"+tau+" n"+n+(wt.weights?" w":"");
const F=m=>m.rq(f,d,{tau,...wt});
for(const se of ["nid","ker","rank"]){T[se]??={};cmp3(se+" "+lab,m=>{const q=m.rqSummary(F(m),{se,covariance:true});return q},1e-6,1e-8,T[se])}
const nd={x:[0,1,-1],z:[2,5,8],g:["a","b","c"]};
for(const type of ["none","direct","percentile"]){if(type!="none"&&s%10)continue;T[type]??={};cmp3("pi "+type+" "+lab,m=>m.rqPredictInterval(F(m),nd,{interval:"confidence",type}),1e-6,1e-8,T[type])}
T.multi??={};cmp3("multi "+lab,m=>m.rqAnova(m.rq(f,d,{tau:[.25,.5,.75],...wt})),1e-6,1e-8,T.multi);
if(f!="y ~ 1"&&!f.includes("0 +")){T.an??={};cmp3("anova "+lab,m=>m.rqAnova(F(m),m.rq("y ~ 1",d,{tau,...wt})),1e-6,1e-8,T.an);}
}
console.log(T,Date.now()-t0);
console.log(JSON.stringify(N.rqSummary(N.rq("y ~ x",{x:[1,2,3,4,5,6,7,8],y:[2,1,4,3,7,5,8,9]}),{se:"rank"})).slice(0,900));
