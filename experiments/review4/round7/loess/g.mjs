import {old,mid,nw,seed,u,z,gens,ref,dot} from "./lib.mjs";
gens.ln2=n=>Array.from({length:n},()=>Math.exp(2*z()));gens.ln1=n=>Array.from({length:n},()=>Math.exp(z()));
seed(+process.argv[2]||4);const t0=Date.now();const C={};let N=0;
while(Date.now()-t0<45000)for(const g in gens)for(const n of [5,6,7,8,10,12,16,30]){const span=[.3,.5,.667,.75,1,1.5][Math.floor(6*u())],degree=Math.floor(3*u());
const x=gens[g](n);if(new Set(x).size<2)continue;const y=x.map(v=>50+Math.sin(v)+z()),o={span,degree,family:"symmetric"};let f;try{f=nw.loess(x,y,o)}catch{continue}N++;
const rob=f.loessState.robust;if(!rob.some(v=>v>0)){(C.allzero??=[]).push([g,n,span,degree]);continue}
const ff=nw.loess(x,y,{span,degree,weights:rob});let d=0,nn=0;x.forEach((_,i)=>{const e=Math.abs(ff.fitted[i]-f.fitted[i]);if(e!==e){if((ff.fitted[i]!==ff.fitted[i])!==(f.fitted[i]!==f.fitted[i]))nn++}else d=Math.max(d,e)});
if(d<1e-6&&!nn)continue;const k=f.surface+">"+ff.surface+(nn?" nan":"");
// distance of each from exact local fits with final weights
const R=x.map(v=>dot(ref(x,v,span,degree,rob),y));const er=q=>Math.max(...q.fitted.map((v,i)=>rob[i]>0?Math.abs(v-R[i]):0));
(C[k]??=[]).push([g,n,span,degree,"d",+d.toFixed(3),"sym-ref",+er(f).toFixed(3),"gau-ref",+er(ff).toFixed(3),n<=30&&d>.5?JSON.stringify([x,y]):""]);}
console.log(N);for(const k in C)console.log(k,C[k].length,C[k].sort((a,b)=>b[5]-a[5]).slice(0,7).map(e=>e.join(" ").slice(0,900)));
