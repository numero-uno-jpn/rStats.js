import {M,rng,st} from "./h.mjs";
// near-ties perturbation continuity: doses jittered by eps*range vs exact ties; p=1 int/direct and p=2
const doses=[1,2,5,10,20,50,100];
for(const p of [1,2])for(const surface of p==1?["interpolate","direct"]:["direct"])for(const degree of [1,2])for(const span of [.2,.3,.5,.75]){const row=[];for(const eps of [1e-13,1e-9,1e-6,1e-4,1e-3,1e-2]){let mx={old:0,new:0},self={old:0,new:0};for(let s=1;s<=12;s++){const r=rng(s);const x=[],x0=[],y=[];for(const d of doses)for(let j=0;j<6;j++){const b=1+j%3;const v=d+eps*100*(r.u()-.5);x.push(p==1?v:[v,b]);x0.push(p==1?d:[d,b]);y.push(20+4*Math.log(d)+b*(p-1)+r.z()*.5)}
 const lo=1.01,hi=99.9;const nd=Array.from({length:25},(_,i)=>{const v=lo+(hi-lo)*i/24;return p==1?v:[v,1.5]});
 for(const f of ["old","new"]){const Q=M[f];const a=Q.loess(x,y,{span,degree,surface}),b=Q.loess(x0,y,{span,degree,surface});const pa=Q.predictLoess(a,nd).fit;const m=Math.max(...pa.filter(v=>!isNaN(v)).map(v=>Math.max(v-45,15-v,0)),0);mx[f]=Math.max(mx[f],m);self[f]=Math.max(self[f],...a.fitted.map((v,i)=>Math.abs(v-b.fitted[i])))}}
 row.push([eps,"outside",+mx.old.toPrecision(2),+mx.new.toPrecision(2),"d.fitted",+self.old.toPrecision(2),+self.new.toPrecision(2)].join(" "))}console.log(p,surface,degree,span,"\n   "+row.join("\n   "))}
