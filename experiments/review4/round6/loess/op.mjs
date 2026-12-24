import {N,O,M,rng,nor,direct,dot,kinds as K} from "./u.mjs";
const kinds={...K,agesp:r=>r()<.6?40:20+Math.floor(r()*50)};const r=rng(31),T=Date.now(),ks=Object.keys(kinds);let c=0;const mx={},ex={},near={worse:0,all:0};
const add=(k,e,i)=>{const q=mx[k]??=[0,0];if(!(e<1e-7))q[1]++;if(!(e<=q[0])){q[0]=e;ex[k]=i}};const rel=(a,b)=>Math.abs(a-b)/(1e-9+Math.max(Math.abs(a),Math.abs(b)));
while(Date.now()-T<50000){const p=r()<.6?1:2+Math.floor(r()*3);const n=(p===1?[6,8,12,20,30]:[15,25,35])[Math.floor(r()*(p===1?5:3))];const kk=Array.from({length:p},()=>ks[Math.floor(r()*ks.length)]);
 const X=Array.from({length:n},()=>kk.map(k=>+kinds[k](r).toFixed(3)));if(kk.some((_,j)=>new Set(X.map(q=>q[j])).size<2))continue;const x=p===1?X.map(q=>q[0]):X;
 const y=X.map(q=>10+Math.sin(q[0])+nor(r));const op={degree:Math.floor(r()*3),span:[.4,.6,.75,1,1.5][Math.floor(r()*5)],surface:r()<.3?'direct':'interpolate'};
 if(r()<.4)op.weights=X.map(()=>r()<.1?0:.5+Math.floor(r()*4));if(p>1){if(r()<.3)op.normalize=false;if(r()<.3)op.parametric=[p-1];if(op.degree===2&&r()<.3)op.dropSquare=[0]}else if(r()<.3)op.cell=[.05,.5,1][Math.floor(r()*3)];
 const info={p,kk:kk.join(),n,op:JSON.stringify(op),x:n<=12?JSON.stringify(x):'',c};
 let f;try{f=N.loess(x,y,op)}catch(e){add('ERR'+e.message.slice(0,30),1,info);continue}
 if(f.fitted.some(Number.isNaN)){add('NaNfit',0,info);continue}
 const L=X.map(()=>[]);for(let j=0;j<n;j++){const e=X.map((_,i)=>i===j?1:0);N.loess(x,e,{...op,statistics:'none'}).fitted.forEach((v,i)=>L[i][j]=v)}
 add('rows',Math.max(...L.map((l,i)=>rel(dot(l,y),f.fitted[i]))),info);
 const tr=L.reduce((a,l,i)=>a+l[i],0);add('trace',rel(tr,f.traceHat),info);const LL=L.flat().reduce((a,v)=>a+v*v,0);add('enp',rel(LL,f.enp),info);
 const w=op.weights??X.map(()=>1),ix=w.flatMap((v,i)=>v>0?[i]:[]);const B=ix.map(i=>ix.map(j=>(i===j?1:0)-L[i][j]*Math.sqrt(w[i]/w[j])));let o=0,t=0;for(const a in ix)for(const b in ix){let m=0;for(const q of B)m+=q[a]*q[b];if(a===b)o+=m;t+=m*m}
 if(o>1e-6){add('one',rel(o,f.oneDelta),info);add('two',rel(t,f.twoDelta),info);const s=Math.sqrt(y.reduce((a,v,i)=>a+w[i]*(v-f.fitted[i])**2,0)/o);add('s',rel(s,f.s),info);
  const se=N.predictLoess(f,x,{se:true}).se;add('se',Math.max(...L.map((l,i)=>{const e=s*Math.sqrt(l.reduce((a,v,j)=>v===0?a:a+v*v/w[j],0));return Number.isFinite(e)?rel(e,se[i]):0})),info)}
 const g=N.loess(x,y,{...op,family:'symmetric'});if(!g.fitted.some(Number.isNaN)){add('sym enp',rel(g.enp,f.enp),info);const g2=N.loess(x,y,{...op,weights:w.map((v,i)=>v*g.loessState.robust[i])});add('sym rows',Math.max(...g.fitted.map((v,i)=>rel(v,g2.fitted[i]))),info)}
 if(p===1)x.forEach((v,i)=>{const D=direct(x,w,v,op.span,op.degree);if(!D)return;near.all++;if(op.surface==='direct'&&(D.full||1))add('direct p=1',rel(f.fitted[i],dot(D.row,y)),{...info,v,g:D.growth})});
 const w7=N.loess(x,y,{...op,weights:w.map(v=>v*7e5)});add('w scale',Math.max(...w7.fitted.map((v,i)=>rel(v,f.fitted[i])),rel(w7.enp,f.enp)),info);
 if(p>1){add('norm unit',(()=>{const k=[1e-3,1e4,60,2.54];if(op.normalize===false)return 0;const h=N.loess(X.map(q=>q.map((v,j)=>v*k[j]+[1000,0,-5,7][j])),y,op);return Math.max(...h.fitted.map((v,i)=>rel(v,f.fitted[i])))})(),info);
  const pl=X.map(q=>3+q.reduce((a,v,j)=>a+v*(j+1),0)),sc=Math.max(...pl.map(Math.abs));if(op.degree>0){const h=N.loess(x,pl,op);const e=Math.max(...h.fitted.map((v,i)=>Math.abs(v-pl[i])))/sc;add('plane new',e,info);const h0=O.loess(x,pl,op);const e0=Math.max(...h0.fitted.map((v,i)=>Math.abs(v-pl[i])))/sc;if(e>1e-6&&e0<1e-7)add('plane lost',e,info)}}
}
console.log(c);for(const k in mx)console.log(k,mx[k],mx[k][1]?JSON.stringify(ex[k]):'');
