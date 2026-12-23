import {N,O,rng,tr,inv,rel} from './h.mjs';
const R=rng(3);let c={};const note=(k,s)=>{c[k]=(c[k]||0)+1;if(c[k]<=2)console.log(k,s)};
const T=['A','B','C','A+B','D'];let n=0;
const arr=x=>Object.values(x);
for(let q=0;q<600;q++){const S=R.i(4,9);const TE=[],se=[],t1=[],t2=[],st=[];
 for(let s=0;s<S;s++){const a=R.u()<.4?R.i(3,4):2;const tt=T.slice().sort(()=>R.u()-.5).slice(0,a);const m=tt.map(()=>R.n()*.8),vv=tt.map(()=>Math.exp(R.n()*.5-2));for(let i=0;i<a;i++)for(let j=i+1;j<a;j++){const f=R.u()<.5;const[x,y]=f?[i,j]:[j,i];TE.push(m[x]-m[y]);se.push(Math.sqrt(vv[x]+vv[y]));t1.push(tt[x]);t2.push(tt[y]);st.push('s'+s)}}
 const g=tr(()=>N.netmeta(TE,se,t1,t2,st));if(typeof g==='string'){note(g.slice(0,70),'');continue}n++;
 // identity: every treatment its own component (sep that never occurs) -> netmeta
 const d=tr(()=>N.discomb(TE,se,t1,t2,st,{sep:'@'}));if(typeof d==='string'){note('d '+d,'');continue}
 if(rel(d['Q.additive'],g.Q)>1e-8||d['df.Q.additive']!==g['df.Q']||Math.abs(d.tau2-g.tau2)>1e-8)note('discomb!=netmeta',JSON.stringify([d['Q.additive'],g.Q,d['df.Q.additive'],g['df.Q'],d.tau2,g.tau2]));
 // units, order, direction
 const cc=[1e-6,1e6,1e-3][R.i(0,2)];const p=TE.map((_,i)=>i).sort(()=>R.u()-.5);const fl=p.map(()=>R.u()<.5);
 for(const [nm,fn,keys] of [['netmeta',(a,b,...r)=>N.netmeta(a,b,...r),['tau2','Q']],['discomb',(a,b,...r)=>N.discomb(a,b,...r),['tau2','Q.additive']]]){
  const a=tr(()=>fn(TE,se,t1,t2,st)),b=tr(()=>fn(p.map((i,j)=>(fl[j]?-1:1)*TE[i]*cc),p.map(i=>se[i]*cc),p.map((i,j)=>fl[j]?t2[i]:t1[i]),p.map((i,j)=>fl[j]?t1[i]:t2[i]),p.map(i=>st[i])));
  if(typeof a==='string'||typeof b==='string'){if(a!==b)note(nm+' err',a+' | '+(typeof b==='string'?b:'ok'));continue}
  if(Math.abs(a.tau2-b.tau2/cc/cc)>1e-7*(1+a.tau2)||rel(a[keys[1]],b[keys[1]])>1e-7)note(nm+' invariance',JSON.stringify([cc,a.tau2,b.tau2/cc/cc,a[keys[1]],b[keys[1]]]));}
 // discomb vs GLS by definition with all rows: contrast covariance with component design
 const dd=N.discomb(TE,se,t1,t2,st);const comps=dd.comps??Object.keys(dd['Comp.common']);
 // old/new decompDesign
 const e=tr(()=>N.decompDesign(g)),eo=tr(()=>O.decompDesign(O.netmeta(TE,se,t1,t2,st)));if(JSON.stringify(e.Q??e.designs)!==JSON.stringify(eo.Q??eo.designs))note('decomp diff',JSON.stringify([e,eo]).slice(0,600));
}
console.log(n,c);console.log(Object.keys(N.discomb([1,2],[1,1],['A','B'],['B','C'],['1','2'])));
