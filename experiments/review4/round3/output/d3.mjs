import {L,N,O,M,js,t,u,z,short,seed} from "./common.mjs";
seed(31);
for(const n of [20,40,80])for(const methodReg of ["PaBa","TS"]){const tab={};let ex;const T=Date.now();let i=0;for(;i<12&&Date.now()-T<7000;i++){
 const x=Array.from({length:n},()=>Math.round((4+4*u())*10)/10),y=x.map(v=>Math.round((v*1.02+.1+.2*z())*10)/10);
 const f=(m)=>t(()=>{m.setSeed(i);const r=m.mcreg(x,y,{methodReg,methodCi:"nestedbootstrap",methodBootstrapCi:"tBoot",nsamples:199,nnested:25});return js([r.intercept.confInt,r.slope.confInt])});
 const a=f(N),c=f(O);const k=(a.startsWith("ERR")?"new err":"new ok")+"/"+(c.startsWith("ERR")?"old err":"old ok");tab[k]=(tab[k]??0)+1;if(a.startsWith("ERR")&&!ex)ex=[js({x,y,i}),a,c]}
 console.log(n,methodReg,tab,ex?.map(v=>short(v,500)));}
// BCa and Student units
const c1={x:[1,2,3,1,5,3,3,3],y:[3,2,6,3,6,5,4,4]};
for(const [k,m] of Object.entries(L))for(const q of [1,2,.5,.1]){m.setSeed(1);const r=m.mcreg(c1.x.map(v=>v*q),c1.y.map(v=>v*q),{methodReg:"TS",methodCi:"bootstrap",methodBootstrapCi:"BCa",nsamples:999});console.log("TS BCa",k,q,js(r.slope.confInt),js(r.intercept.confInt.map(v=>v/q)))}
const c2={x:[5,4,4,5,2,5,1],y:[5,7,7,7,2,8,1]};
for(const [k,m] of Object.entries(L))for(const q of [1,2,.1,.3]){m.setSeed(218);const r=m.mcreg(c2.x.map(v=>v*q),c2.y.map(v=>v*q),{methodReg:"Deming",methodCi:"bootstrap",methodBootstrapCi:"Student",nsamples:99});console.log("Dem Stud",k,q,js(r.slope),js(r.warnings))}
