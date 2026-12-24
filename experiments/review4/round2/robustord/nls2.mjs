import {rng} from './rng.mjs';
const L={};for(const k of ['new','mid','old'])L[k]=await import(`../lib/${k}.mjs`);
console.warn=()=>{};let cnt={},shown=0;const bump=(k,v=1)=>cnt[k]=(cnt[k]??0)+v;const T0=Date.now();
const lin=(Z,y)=>{ // residual SS of y on columns Z (0,1,2)
 if(Z.length===0)return y.reduce((s,v)=>s+v*v,0);if(Z.length===1){const z=Z[0];const zz=z.reduce((s,v)=>s+v*v,0),zy=z.reduce((s,v,i)=>s+v*y[i],0);return y.reduce((s,v)=>s+v*v,0)-(zz>0?zy*zy/zz:0)}
 const mz=Z.map(z=>z.reduce((a,b)=>a+b,0)/y.length),my=y.reduce((a,b)=>a+b,0)/y.length; /* second column is 1 */return lin([Z[0].map(v=>v-mz[0])],y.map(v=>v-my))};
const M={
 expc:{f:'y ~ a*exp(-b*x)+c',g:(b,x)=>Math.exp(-b*x),c:1,st:{a:4,b:.5,c:1},B:[-1.5,25]},
 mm:{f:'y ~ a*x/(b+x)',g:(b,x)=>x/(b+x),c:0,st:{a:5,b:1},B:[-.29,400]},
 exp:{f:'y ~ a*exp(-b*x)',g:(b,x)=>Math.exp(-b*x),c:0,st:{a:4,b:.5},B:[-3,25]},
 sin:{f:'y ~ a*sin(b*x)',g:(b,x)=>Math.sin(b*x),c:0,st:{a:4,b:1.1},B:[0,6]},
 sinc:{f:'y ~ a*sin(b*x)+c',g:(b,x)=>Math.sin(b*x),c:1,st:{a:4,b:1.1,c:1},B:[0,6]},
};
for(let seed=1;Date.now()-T0<52000;seed++){const R=rng(seed);const mk=R.pick(['expc','expc','mm','sinc','sin']),m=M[mk];const n=R.pick([6,8,12,20]);
 const x=Array.from({length:n},(_,i)=>.3+i*6/n+(R.u()*.3)),sd=R.pick([.3,.8,1.5]);const st=m.st;
 const y=x.map(v=>st.a*m.g(st.b,v)+(m.c?st.c:0)+sd*R.nrm());const level=R.pick([.95,.8,.9]);
 let fit;try{fit=L.new.nls(m.f,{x,y},{start:st})}catch(e){bump(mk+' fit err');continue}
 const C=fit.coefficients;const F=L.new.qt((1+level)/2,fit.dfResidual)**2;const target=fit.deviance*(1+F/fit.dfResidual);
 const NB=6000;const bs=Array.from({length:NB+1},(_,i)=>m.B[0]+(m.B[1]-m.B[0])*(mk==='mm'?(i/NB)**2:i/NB));const G=bs.map(b=>x.map(v=>m.g(b,v)));
 const Sb=(gg)=>lin(m.c?[gg,x.map(()=>1)]:[gg],y);
 const prof={b:b=>Sb(x.map(v=>m.g(b,v))),a:a=>{let best=Infinity,bi=0;G.forEach((gg,i)=>{const r=y.map((v,k)=>v-a*gg[k]);let s;if(m.c){const q=r.reduce((u,v)=>u+v,0)/n;s=r.reduce((u,v)=>u+(v-q)**2,0)}else s=r.reduce((u,v)=>u+v*v,0);if(s<best){best=s;bi=i}});
   // refine
   let lo=bs[Math.max(0,bi-1)],hi=bs[Math.min(NB,bi+1)];const h=b=>{const r=y.map((v,k)=>v-a*m.g(b,x[k]));const q=m.c?r.reduce((u,v)=>u+v,0)/n:0;return r.reduce((u,v)=>u+(v-q)**2,0)};for(let i=0;i<60;i++){const p=lo+(hi-lo)/3,q=hi-(hi-lo)/3;if(h(p)<h(q))hi=q;else lo=p}return Math.min(best,h((lo+hi)/2))}};
 // global minimum?
 const gmin=Math.min(...G.map(Sb));if(gmin<fit.deviance*(1-1e-6)){bump(mk+' local fit');continue}
 let res={};for(const lib of ['new','old']){try{res[lib]=L[lib].nlsConfint(L[lib].nls(m.f,{x,y},{start:st}),{level,parm:['a','b']}).values}catch(e){res[lib]=e.message}}
 if(typeof res.new==='string'){bump(mk+' confint err '+res.new.slice(0,50));continue}
 ['a','b'].forEach((p,i)=>[0,1].forEach(s=>{const v=res.new[i][s],o=res.old?.[i]?.[s];
  const scan=()=>{ // first crossing outward from estimate, by steps
   const e=C[p],dir=s?1:-1;const se=Math.sqrt(fit.covariance[i][i]);let d=se/20,b=e;for(let k=0;k<400;k++){const nb=b+dir*d;if(p==='b'&&(nb<m.B[0]||nb>m.B[1]))return 'edge';if(prof[p](nb)>target)return [b,nb];b=nb;d*=k>60?1.03:1}return 'none'};
  if(!Number.isFinite(v)){const q=scan();bump(`${mk} ${p}${s} NaN true ${Array.isArray(q)?'EXISTS':q}`);if(Array.isArray(q)){if(Number.isFinite(o))bump(`${mk} ${p}${s}  NaN, old finite`);if(Number.isFinite(o)&&shown++<12)console.log('NaN',seed,mk,p,s,level,'scan',q,'old',o,'S(old)/target',prof[p](o)/target,'est',C[p],JSON.stringify({n,x:x.map(v=>+v.toFixed(4)),y:y.map(v=>+v.toFixed(4))}))}return}
  if(p==='b'&&(v<m.B[0]||v>m.B[1])){bump(mk+' b outside');return}
  const S=prof[p](v);
  if(Math.abs(S-target)<=1e-5*target){const w=scan();const good=Array.isArray(w)&&v>=Math.min(...w)-1e-3*Math.abs(w[1]-w[0])&&v<=Math.max(...w)+1e-3*Math.abs(w[1]-w[0]);bump(`${mk} ${p}${s} ${good?'ok':'crosses, not first'}`);if(!good&&shown++<14)console.log('NOTFIRST',seed,mk,p,s,'got',v,'scan',w,'old',o,'est',C[p])}
  else{const w=scan();bump(`${mk} ${p}${s} ${S<target?'BELOW':'ABOVE'}${Number.isFinite(o)&&Math.abs(prof[p](o)-target)<1e-5*target?' old right':''}`);if(shown++<14)console.log('OFF',seed,mk,p,s,'got',v,'S/target',S/target,'scan',w,'old',o,'est',C[p])}
 }));
}
console.log(Object.entries(cnt).sort().map(e=>e.join(': ')).join('\n'));
