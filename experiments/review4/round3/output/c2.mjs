import {L,N,O,M,js,t,u,z,short,seed} from "./common.mjs";
// real zero-se & old vs new ordinary
const X=[6,4,5,4,5,5,4,5,5,5],Y=[5,3,4,3,4,4,3,2,4,4];
for(const o of [{paired:true},{},{varEqual:true},{paired:true,rmCorrection:true},{glass:"glass1"}])for(const c of ["stud","basic","perc"])for(const k of [1,.1]){
 const f=(m)=>{m.setSeed(1);const r=m.bootTTOST(X.map(v=>v*k),Y.map(v=>v*k),{...o,eqb:k,bootCi:c});return [r.pValue,r.raw.confInt.map(v=>v/k),r.smd.confInt,r.smd.se]};
 const a=[N,M,O].map(m=>js(t(()=>f(m))));if(a[0]!==a[1]||a[0]!==a[2]||k===1)console.log(js(o),c,k,"\n N",a[0],"\n M",a[1]===a[0]?"same":a[1],"\n O",a[2]===a[0]?"same":a[2]);}
// continuous data: identical to old?
let diff=0;for(let i=0;i<150;i++){const n=5+Math.floor(u()*10),a=Array.from({length:n},()=>45000+z()),b=Array.from({length:n},()=>45000+z());const p=u()<.5;const f=(m)=>{m.setSeed(i);const r=m.bootTTOST(a,b,{paired:p,eqb:1,R:299});return [r.pValue,r.raw.confInt,r.smd.confInt]};if(js(f(N))!==js(f(O)))diff++<3&&console.log(js(f(N)),js(f(M)),js(f(O)))}console.log("cont diff old",diff);
