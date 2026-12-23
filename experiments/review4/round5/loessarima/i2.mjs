import * as A from '../lib/new.mjs';import{mk,genx}from'./u.mjs';
const kinds=['unif','grid','ln3','two','out','near','ties','pop','date','round','tenm'];const t0=Date.now();let seed=0;const S={};const ex=[];
while(Date.now()-t0<20000){seed++;const R=mk(seed);const k=R.pick(kinds),n=R.int(8,40);let x=k==='round'?Array.from({length:n},()=>{const a=R.int(1,9);return R.pick([a*.1,a/10,a*.3/3,.1+(a-1)*.1])}):k==='tenm'?Array.from({length:n},()=>R.int(0,8)/8+R.pick([0,0,1e-10,2e-10,1e-12])):genx(R,k,n);const off=R.pick([0,0,45000,2000]);if(k!=='tenm')x=x.map(v=>v+off);if(new Set(x).size<3)continue;const y=x.map((v,i)=>30+R.N()+i%3);const w=R.u()<.4?x.map(()=>R.pick([1,2,.5,1,0])):x.map(()=>1);
const op={span:R.pick([.3,.5,.75,1,1.5]),degree:R.pick([0,1,2]),weights:w,surface:R.pick(['interpolate','interpolate','direct'])};const s=(S[k]??={n:0,pf:0,L:0,enp:0,one:0,se:0,anova:0,shift:0});let f;try{f=A.loess(x,y,op)}catch(e){console.log(seed,e.message);continue}s.n++;
const nd=[...x,...x.slice(1).map((v,i)=>(v+x[i])/2)];const p=A.predictLoess(f,nd,{se:true});const e=(q)=>{if(ex.length<14)ex.push(q+' '+seed+' '+k+' '+JSON.stringify({...op,weights:op.weights.some(v=>v!==1)}))};
if(x.some((v,i)=>!(Math.abs(p.fit[i]-f.fitted[i])<1e-6)&&!Number.isNaN(f.fitted[i]))){s.pf++;e('pf')}
const L=nd.map(()=>[]);for(let j=0;j<n;j++){const u=x.map((_,i)=>+(i===j));const q=A.predictLoess(A.loess(x,u,{...op,statistics:'none'}),nd).fit;q.forEach((v,i)=>L[i][j]=v)}
const G=Math.max(...L.flat().map(Math.abs));if(!(G<1e4))continue;
if(nd.some((_,i)=>!Number.isNaN(p.fit[i])&&!(Math.abs(L[i].reduce((a,l,j)=>a+l*y[j],0)-p.fit[i])<1e-6*(1+G)))){s.L++;e('L')}
const H=L.slice(0,n);if(H.flat().some(Number.isNaN))continue;const tr=H.reduce((a,r,i)=>a+r[i],0),ss=H.flat().reduce((a,v)=>a+v*v,0);if(!(Math.abs(f.enp-ss)<1e-6*(1+ss)*(1+G))){s.enp++;e('enp '+f.enp+' '+ss)}
const pos=w.map((v,i)=>i).filter(i=>w[i]>0);let one=0;const B=pos.map(i=>pos.map(j=>(i===j?1:0)-H[i][j]*Math.sqrt(w[i]/w[j])));one=B.flat().reduce((a,v)=>a+v*v,0);if(!(Math.abs(f.oneDelta-one)<1e-6*(1+one)*(1+G))){s.one++;e('one '+f.oneDelta+' '+one)}
const sig=Math.sqrt(pos.reduce((a,i)=>a+w[i]*f.residuals[i]**2,0)/f.oneDelta);if(!(Math.abs(f.s-sig)<1e-8*(1+sig))&&f.oneDelta>1e-6)s.se++;
if(f.oneDelta>1e-6&&nd.some((_,i)=>{const z=f.s*Math.sqrt(L[i].reduce((a,l,j)=>Math.abs(l)<1e-13?a:a+l*l/w[j],0));return !Number.isNaN(p.se[i])&&!(Math.abs(z-p.se[i])<1e-5*(1+z))})){s.se++;e('se')}
const g=A.loess(x,y.map(v=>v+1000),op);if(g.fitted.some((v,i)=>!(Math.abs(v-1000-f.fitted[i])<1e-6*(1+G))&&!Number.isNaN(v))){s.shift++;const o=await import("../lib/old.mjs");const d=[A,o].map(Z=>{const a=Z.loess(x,y,op).fitted,b=Z.loess(x,y.map(v=>v+1000),op).fitted;return [Math.max(...a.map((v,i)=>Math.abs(b[i]-1000-v))),a.map(v=>v.toFixed(2)).join(" ")]});console.log(seed,k,G,JSON.stringify(d),x.map(v=>v-Math.min(...x)).join(","),y.map(v=>v.toFixed(1)).join())}}
console.log(seed);console.table(S);console.log(ex.join('\n'))
