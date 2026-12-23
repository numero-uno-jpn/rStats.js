import {N,O,rng,tr,inv,rel} from './h.mjs';
const R=rng(8);let c={};const note=(k,s)=>{c[k]=(c[k]||0)+1;if(c[k]<=2)console.log(k,s)};
const near=(a,b,t=1e-7)=>(Number.isNaN(a)&&Number.isNaN(b))||a===b||Math.abs(a-b)<=t*(1+Math.abs(b));
const pickO=()=>{const o={};if(R.u()<.6)o.methodTau=['REML','DL','PM','ML','SJ','HE','EB','HS'][R.i(0,7)];if(R.u()<.5)o.methodRandomCi='HK';if(R.u()<.3)o.levelMa=.9;if(R.u()<.3)o.levelPredict=.8;if(R.u()<.3)o.levelHetstat=.9;if(R.u()<.2)o.methodTauCi=['QP','J','BJ'][R.i(0,2)];return o};
const t0=Date.now();let n=0;
while(Date.now()-t0<45000){n++;const k=R.i(3,8);const cn=(p,lo=5,hi=60)=>{const N1=Array.from({length:k},()=>R.i(lo,hi));return[N1.map(m=>{let s=0;const q=Math.min(.95,p*Math.exp(R.n()*.6));for(let i=0;i<m;i++)s+=R.u()<q;return s}),N1]};
 const o=pickO();const[e1,n1]=cn(.15),[e2,n2]=cn(.25);const miss=R.u()<.2?R.i(0,k-1):-1;if(miss>=0)e1[miss]=NaN;const m1=n1.map(()=>R.n()*2+10),s1=n1.map(()=>1+R.u()),m2=n1.map(()=>R.n()*2+10),s2=n1.map(()=>1+R.u());const lab=n1.map((_,i)=>'L'+i);
 const sb=(a,r)=>r.map(i=>a[i]);const oo=R.u()<.5?{...o,studlab:1}:o;const w=(r)=>oo.studlab?{...oo,studlab:sb(lab,r)}:oo;
 const nf={nullEffect:.3};
 const fs={binMH:r=>N.metabin(sb(e1,r),sb(n1,r),sb(e2,r),sb(n2,r),{...w(r),sm:'OR'}),binRD:r=>N.metabin(sb(e1,r),sb(n1,r),sb(e2,r),sb(n2,r),{...w(r),sm:'RD'}),binInv:r=>N.metabin(sb(e1,r),sb(n1,r),sb(e2,r),sb(n2,r),{...w(r),method:'Inverse'}),peto:r=>N.metabin(sb(e1,r),sb(n1,r),sb(e2,r),sb(n2,r),{...w(r),sm:'OR',method:'Peto'}),
 inc:r=>N.metainc(sb(e1,r),sb(n1,r),sb(e2,r),sb(n2,r),w(r)),incInv:r=>N.metainc(sb(e1,r),sb(n1,r),sb(e2,r),sb(n2,r),{...w(r),method:'Inverse'}),cont:r=>N.metacont(sb(n1,r),sb(m1,r),sb(s1,r),sb(n2,r),sb(m2,r),sb(s2,r),{...w(r),sm:'SMD'}),prop:r=>N.metaprop(sb(e1,r),sb(n1,r),{...w(r),...nf}),rate:r=>N.metarate(sb(e1,r),sb(n1,r),{...w(r),...nf}),glmm:r=>{const{methodTau,methodTauCi,...q}=w(r);return N.metapropGlmm(sb(e1,r),sb(n1,r),q)}};
 const nm=Object.keys(fs)[n%10];if(nm==='glmm'&&R.u()<.6)continue;const f=fs[nm];const all=n1.map((_,i)=>i);const m=tr(()=>f(all));if(typeof m==='string'){note(nm+' '+m,JSON.stringify(o));continue}
 for(const pooled of ['common','random'])for(const [fn,sub] of [['metainf',all.map(i=>all.filter(j=>j!==i))],['metacum',all.map(i=>all.slice(0,i+1))]]){const s=tr(()=>N[fn](m,{pooled}));if(typeof s==='string'){note(nm+fn+s,JSON.stringify({o,e1,n1,e2,n2}));continue}
  sub.forEach((r,i)=>{const d=tr(()=>f(r));if(typeof d==='string')return;for(const [a,b] of [['TE','TE.'+pooled],['seTE','seTE.'+pooled],['lower','lower.'+pooled],['upper','upper.'+pooled],['pval','pval.'+pooled],['tau2','tau2'],['I2','I2'],['k','k']])if(!near(s[a][i],d[b],nm==='glmm'?1e-5:1e-7))note(`${nm} ${fn} ${pooled} ${a}`,JSON.stringify({i,got:s[a][i],want:d[b],kk:d.k,o,e1,n1,e2,n2}))})}
 // subgroup
 const g=all.map(i=>i%2?'b':'a');const sg=tr(()=>N.metaSubgroup(m.Q?.length?N.metaprop(e1,n1):m,g,r=>f(r)));if(typeof sg==='string')note('sub '+nm+sg,JSON.stringify(o));
 if(!['glmm'].includes(nm)&&m.k>=3){const cc=[1e-6,1e6][R.i(0,1)];const A=N.metagen(m.TE,m.seTE,o),B=N.metagen(m.TE.map(z=>-z*cc),m.seTE.map(z=>z*cc),o);
  for(const q of ['TE.random','seTE.random','tau','lower.tau','upper.tau','upper.predict'])if(!near(q==='TE.random'?-A[q]:q==='upper.predict'?-A['lower.predict']:A[q],B[q]/cc,1e-6))note('units '+q,JSON.stringify([cc,A[q],B[q]/cc,o,m.TE,m.seTE]));
  const ta=tr(()=>N.trimfill(A)),tb=tr(()=>N.trimfill(B));if(typeof ta!=='string'&&(ta.k0!==tb.k0||!near(ta.meta['TE.random'],-tb.meta['TE.random']/cc,1e-6)))note('trimfill units',JSON.stringify([ta.k0,tb.k0,ta.side,tb.side,m.TE,m.seTE]));
  if(typeof ta!=='string'){const dd=N.metagen(ta.TE,ta.seTE,o);for(const q of ['lower.random','upper.tau2','lower.predict','upper.I2','upper.common'])if(!near(dd[q],ta.meta[q]))note('trimfill '+q,JSON.stringify([dd[q],ta.meta[q],o]))}}
}
console.log(n,c);
