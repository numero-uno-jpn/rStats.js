// consistency: one operator
import {nw,seed,u,z,gens,ref,dot} from "./lib.mjs";
gens.jit=n=>Array.from({length:n},(_,i)=>[0,1,2,5,10][i%5]+1e-4*u());gens.ln2=n=>Array.from({length:n},()=>Math.exp(2*z()));gens.outl=n=>Array.from({length:n},(_,i)=>i?u():200);
seed(+process.argv[2]||11);const t0=Date.now();const bad={};let N=0,sw=0,symd=0;const symEx=[];
const chk=(nm,a,b,tol,info)=>{if(!(Math.abs(a-b)<=tol*(1+Math.abs(b)))&&!(a!==a&&b!==b)){(bad[nm]??=[]).push(info+` ${a} ${b}`)}};
while(Date.now()-t0<50000)for(const g in gens)for(const n of [9,15,30]){const span=[.3,.5,.667,.75,1,1.5][Math.floor(6*u())],degree=Math.floor(3*u()),family=u()<.6?"gaussian":"symmetric";
const x=gens[g](n);if(new Set(x).size<2)continue;const y=x.map(v=>50+Math.sin(v)+z()),o={span,degree,family},wt=u()<.5?x.map(()=>.2+3*u()):undefined;if(wt){o.weights=wt;if(u()<.3)wt[2]=0}
const f=nw.loess(x,y,o);N++;const info=[g,n,span,degree,family[0],wt?"w":"",f.surface].join(" ");if(f.surface==="direct")sw++;
const W=wt??x.map(()=>1),rob=f.loessState.robust;
const lo=Math.min(...x),hi=Math.max(...x),nd=[lo,hi,(lo+hi)/2,lo+.1*(hi-lo),x[3],x[1]];
const pr=nw.predictLoess(f,nd,{se:true});
chk("pred=fit",pr.fit[4],f.fitted[3],1e-9,info);chk("pred=fit",pr.fit[5],f.fitted[1],1e-9,info);
// gaussian operator by unit vectors
const G={span,degree,weights:wt??x.map(()=>1),statistics:"none"};
const Lc=x.map((_,j)=>nw.loess(x,x.map((_,i)=>+(i===j)),{...G,surface:f.surface}));const inter=nw.loess(x,y,{...G});
if(family==="gaussian"&&inter.surface!==f.surface)chk("surf",1,0,0,info);
const L=x.map((_,i)=>Lc.map(c=>c.fitted[i]));if(L.some(r=>r.some(v=>v!==v)))continue;
if(family==="gaussian"){x.forEach((_,i)=>chk("lin",dot(L[i],y),f.fitted[i],1e-8,info))}
let tr=0,enp=0;L.forEach((r,i)=>{tr+=r[i];r.forEach(v=>enp+=v*v)});chk("trace",f.traceHat,tr,1e-8,info);chk("enp",f.enp,enp,1e-7,info);
const K=x.flatMap((_,i)=>W[i]>0?[i]:[]);const B=K.map(i=>K.map(j=>(i===j)-L[i][j]*Math.sqrt(W[i]/W[j])));let d1=0,d2=0;const M=K.map((_,a)=>K.map((_,b)=>B.reduce((s,r)=>s+r[a]*r[b],0)));M.forEach((r,a)=>{d1+=r[a];r.forEach(v=>d2+=v*v)});
chk("d1",f.oneDelta,d1,1e-7,info);chk("d2",f.twoDelta,d2,1e-7,info);
if(family==="gaussian"&&d1>1e-4)chk("s",f.s,Math.sqrt(K.reduce((a,i)=>a+W[i]*(y[i]-f.fitted[i])**2,0)/d1),1e-6,info);
// final-weight operator
const FW={...G,surface:f.surface,weights:W.map((v,i)=>v*rob[i])};
if(FW.weights.some(v=>v>0)){const ff=nw.loess(x,y,FW);x.forEach((_,i)=>chk("final",ff.fitted[i],f.fitted[i],1e-7,info));
if(family==="symmetric"){symd++;const auto=nw.loess(x,y,{...FW,surface:undefined});const d=Math.max(...x.map((_,i)=>Math.abs(auto.fitted[i]-f.fitted[i])));if(d>1e-6)symEx.push(info+" auto "+auto.surface+" d="+d.toFixed(3)+" ginit "+inter.surface)}
const P=x.map((_,j)=>nw.predictLoess(nw.loess(x,x.map((_,i)=>+(i===j)),FW),nd).fit);
if(f.surface===ff.surface)nd.forEach((_,k)=>{const l=P.map(c=>c[k]);let v=0;l.forEach((q,i)=>{if(q!==0)v+=q*q/W[i]});chk("se",pr.se[k],f.s*Math.sqrt(v),1e-6,info);chk("pfit",pr.fit[k],dot(l,y),1e-7,info)});}
if(f.surface==="direct")x.forEach((v,i)=>{const r=ref(x,v,span,degree,FW.weights);if(r.some(q=>q!==q))return;if(r.reduce((a,q)=>a+Math.abs(q),0)>90)return;chk("directref",f.fitted[i],dot(r,y),1e-7,info)});
}
console.log(N,"sw",sw);for(const k in bad)console.log(k,bad[k].length,bad[k].slice(0,6));console.log("sym",symd,symEx.length,symEx.slice(0,12));
