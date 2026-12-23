import * as N from '../lib/new.mjs';import * as O from '../lib/old.mjs';import {rng,LL,pairIdx} from './h.mjs';import {plan,maxOwn,nt,nr,cov,thOf,Rm,psd} from './g.mjs';
export function gen(s){const R=rng(s*104729+7);const S=['UN','UN','GEN','GEN','CS','HCS','DIAG','AR','HAR','CAR','SPEXP','SPGAU','SPLIN','SPRAT','SPSPH','ID'];
 const J=R.i(2,4),m=R.i(6,12),d={y:[],v:[],a:[],b:[],x:[],z:[],o:[],g:[],e:[]};const drop=R.pick([0,.2,.4]);
 for(let o=0;o<m;o++){const u=R.n()*.4,w=R.n()*.3;let any=0;for(let j=0;j<J;j++){if(R.u()<drop&&!(j===J-1&&!any))continue;any=1;const vv=.02+R.u()*.1,x=R.i(0,6)/2,z=R.n();d.y.push(.3+.2*j+u+w*x+.3*(j%2?1:-1)*R.n()+Math.sqrt(vv)*R.n());d.v.push(vv);d.a.push('ABCD'[j]);d.b.push('pqr'[R.i(0,2)]);d.x.push(x);d.z.push(z);d.o.push('s'+(10+o));d.g.push('g'+R.i(1,4));d.e.push('e'+d.y.length)}}
 const k=d.y.length;const terms=[],form=[],struct=[];const nT=R.u()<.3?2:1;
 for(let ti=0;ti<nT;ti++){const st=R.pick(S);struct.push(st);const inn=ti?'b':'a',out=ti?'g':'o';let t;
  if(st==='GEN'){const three=R.u()<.6;const Z=d.x.map((x,i)=>three?[1,x,d.z[i]]:[1,x]);form.push(`~ ${three?'x + z':'x'} | ${out}`);t={struct:st,Z,lev:[0,1],out:d[out]}}
  else if(st==='CAR'||st.startsWith('SP')){form.push(`~ x | ${out}`);t={struct:st,co:d.x.map(x=>[x]),lev:[0,1],out:d[out]}}
  else{const lev=[...new Set(d[inn])].sort();form.push(`~ ${inn} | ${out}`);t={struct:st,lev,in:d[inn].map(z=>lev.indexOf(z)),out:d[out]}}terms.push(t)}
 const sig=[];if(R.u()<.3||nT===0){form.push('~ 1 | e');sig.push(d.e)}
 let V=d.v;if(R.u()<.3)V=N.vcalc(d.v,{cluster:d.o,obs:d.a.map(z=>'ABCD'.indexOf(z)+1),rho:.4});V=V.V??V.vcov??V;
 const Vm=Array.isArray(V[0])?V:d.v.map((a,i)=>d.v.map((_,j)=>i===j?a:0));
 const mod=R.i(0,2);const reml=R.u()<.6;const X=d.y.map((_,i)=>mod?[1,d.x[i]]:[1]);
 const D={k,V:Vm,sig,terms,y:d.y,X,reml};
 // fixed
 const p=R.pick([0,0,.3,.6]);const fix={sigma2:sig.map(()=>R.u()<p?.05:null),terms:terms.map(t=>{const q=nr(t);let r;for(;;){r=Array.from({length:q},()=>t.struct.startsWith('SP')?1.3:t.struct==='CAR'?.6:Math.round((R.u()*1.8-.9)*10)/10);if(!['CS','HCS'].includes(t.struct)||r[0]>-1/(t.lev.length-1)){if(!['UN','GEN'].includes(t.struct)||psd(Rm(t,r)))break}}
  // pairs never together
  const tog=new Set();if(t.struct==='UN')for(let a=0;a<k;a++)for(let b=0;b<a;b++)if(t.out[a]===t.out[b]&&t.in[a]!==t.in[b])tog.add(pairIdx(t.lev.length,t.in[a],t.in[b]));
  const o={t:Array.from({length:nt(t)},()=>R.u()<p?R.pick([0,.05,.3]):null),r:r.map((v)=>R.u()<p?v:null)};o.un=t.struct==='UN'?r.map((_,i)=>!tog.has(i)&&o.r[i]===null):r.map(()=>false);o.r=o.r.map((v,i)=>o.un[i]?0:v);return o})};
 const opt={random:form,struct,data:d,method:reml?'REML':'ML'};if(mod)opt.mods='~ x';
 if(sig.length)opt.sigma2=fix.sigma2;fix.terms.forEach((z,i)=>{const tv=z.t,rv=z.r.map((v,c)=>z.un[c]?null:v);if(tv.some(v=>v!==null))opt[i?'gamma2':'tau2']=tv;if(rv.some(v=>v!==null))opt[i?'phi':'rho']=rv});
 return{R,D,fix,opt,V,struct}}
if(process.argv[1].endsWith('a2.mjs')){const [a,b,only]=[+process.argv[2],+process.argv[3],process.argv[4]];let c=0,tN=0,tO=0,T0=Date.now();
for(let s=a;s<b&&Date.now()-T0<52000;s++){const G=gen(s);if(only&&!G.struct.includes(only))continue;if(G.D.k<9)continue;c++;const {D,opt,V,fix,R}=G;let f,g,e1,e2,t=performance.now();try{f=N.rmaMv(D.y,V,opt)}catch(e){e1=e.message}const dt=performance.now()-t;tN+=dt;t=performance.now();try{g=O.rmaMv(D.y,V,opt)}catch(e){e2=e.message}tO+=performance.now()-t;
 const desc=()=>`${s} ${G.struct} k${D.k} ${opt.method} fix ${JSON.stringify(fix.terms.map(z=>[z.t,z.r]))}`;
 if(!f){console.log(desc(),'ERR',e1,'| old',g?g['fit.stats'][opt.method].ll:e2,'| feasible',D.terms.map((t,i)=>['UN','GEN'].includes(t.struct)?fix.terms[i].r+'':''));continue}
 const th=thOf(f);const mi=LL(D.y,cov(D,th),D.X,D.reml),rep=f['fit.stats'][opt.method].ll;const o=maxOwn(D,fix,R,{from:th,starts:4,polish:D.k<40});const oll=g?g['fit.stats'][opt.method].ll:NaN;
 const db=Math.max(...f.beta.map((q,i)=>Math.abs(q-mi.beta[i])/f.se[i]),...f.se.map((q,i)=>Math.abs(q/Math.sqrt(mi.vb[i][i])-1)));
 if(!(Math.abs(mi.ll-rep)<1e-7)||db>1e-6||o.ll>rep+1e-5||oll>rep+1e-6||dt>2500)console.log(desc(),'\n    adj',(mi.ll-rep).toExponential(1),'db',db.toExponential(1),'GAP',(o.ll-rep).toExponential(2),'old-new',(oll-rep).toExponential(1),'ms',dt|0,'est',JSON.stringify([f.sigma2,f.tau2,f.rho,f.gamma2,f.phi].map(z=>z.map(v=>+v.toFixed(3)))),'own',JSON.stringify(o.th&&[o.th.sigma2,...o.th.terms.map(z=>[z.t,z.r])].map(z=>z.map(v=>Array.isArray(v)?v.map(q=>+q.toFixed(3)):+v.toFixed(3)))))}
console.log({c,tN,tO})}
