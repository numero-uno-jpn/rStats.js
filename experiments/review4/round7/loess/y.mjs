import {old,mid,nw,seed,u,z,gens,ref,dot} from "./lib.mjs";
gens.agemore=n=>Array.from({length:n},()=>u()<.4?40:Math.round(20+45*u()));gens.pack=n=>Array.from({length:n},()=>u()<.5?20:Math.round(5+35*u()));gens.gest=n=>Array.from({length:n},()=>Math.round(39+1.5*z()-(u()<.1?6*u():0)));
seed(+process.argv[2]||8);const t0=Date.now();const S={};const ex=[];
while(Date.now()-t0<45000)for(const g of ["agerep","agemore","pack","gest","int10","int5","dose","logdose","pois"])for(const n of [20,50,100,200])for(const span of [.3,.5,.75]){const o={span,degree:2,statistics:"none"};
const x=gens[g](n),y=x.map(()=>50+z()),Z=x.map(()=>1);if(new Set(x).size<3)continue;const F=[old,mid,nw].map(m=>m.loess(x,y,o)),s=S[g]??={c:0,ch:0,big:0,near:[0,0,0],worse:0,line:[0,0,0],crude:0};s.c++;
const d=Math.max(...x.map((_,i)=>Math.abs(F[0].fitted[i]-F[2].fitted[i])));if(!(d>1e-6))continue;s.ch++;if(d<.1)continue;
if(d>5){s.crude++;continue}s.big++;
const R=x.map(v=>dot(ref(x,v,span,2,Z),y)),E=F.map(f=>Math.max(...x.map((_,i)=>Math.abs(f.fitted[i]-R[i]))));E.forEach((v,i)=>s.near[i]+=v);if(E[2]>E[0]+.1){s.worse++;ex.push([E[2]-E[0],g,n,span,E.map(v=>v.toFixed(2)).join("/"),"d",d.toFixed(2),F[2].surface,F[2].warnings.length,n<=50?JSON.stringify([x,y.map(v=>+v.toFixed(1))]):""])}
const ln=x.map(v=>2*v+1),rg=2*(Math.max(...x)-Math.min(...x));[old,mid,nw].forEach((m,i)=>{const f=m.loess(x,ln,o);s.line[i]=Math.max(s.line[i],Math.max(...f.fitted.map((v,j)=>Math.abs(v-ln[j])))/rg)});
}
for(const k in S){const s=S[k];console.log(k,"n",s.c,"changed",s.ch,"d>5",s.crude,".1<d<5",s.big,"mean max|fit-local|",s.near.map(v=>(v/s.big).toFixed(2)).join("/"),"new worse",s.worse,"line err/range",s.line.map(v=>v.toFixed(3)).join("/"))}
ex.sort((a,b)=>b[0]-a[0]);console.log(ex.slice(0,8).map(e=>e.join(" ").slice(0,200)));console.log(ex.find(e=>e[2]===20)?.join(" "));
