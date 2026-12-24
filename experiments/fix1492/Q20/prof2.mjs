import {N,O,rng,tr} from './lib.mjs';import {nm} from './dense.mjs';
// limits of confintLmer against an independent constrained likelihood (V written out, Nelder-Mead from several starts)
const S=+process.argv[2],secs=+process.argv[3]||80,t0=Date.now(),st={},inc=(k,v=1)=>st[k]=(st[k]||0)+v;let sh=0,mx=0;const old=process.argv[4]==='old';
const like=(y,X,terms,W)=>{const n=y.length;return (cov,sig)=>{const V=Array.from({length:n},(_,i)=>{const r=new Float64Array(n);r[i]=sig*sig/W[i];return r});
 terms.forEach((t,k)=>{const C=cov[k];for(let i=0;i<n;i++)for(let j=0;j<=i;j++)if(t.g[i]===t.g[j]){let s=0;for(let a=0;a<C.length;a++)for(let b=0;b<C.length;b++)s+=t.Z[i][a]*C[a][b]*t.Z[j][b];V[i][j]+=s}});
 let ld=0;for(let j=0;j<n;j++)for(let i=j;i<n;i++){let s=V[i][j];for(let a=0;a<j;a++)s-=V[i][a]*V[j][a];if(i===j){if(!(s>0))return Infinity;V[j][j]=Math.sqrt(s);ld+=Math.log(s)}else V[i][j]=s/V[j][j]}
 const cols=[];const p=X[0].length;for(let c=0;c<=p;c++){const v=c<p?X.map(r=>r[c]):y.slice();for(let i=0;i<n;i++){let s=v[i];for(let a=0;a<i;a++)s-=V[i][a]*v[a];v[i]=s/V[i][i]}
  for(let q=0;q<2;q++)for(const k of cols){let s=0;for(let i=0;i<n;i++)s+=v[i]*k[i];for(let i=0;i<n;i++)v[i]-=s*k[i]}let s=0;for(const a of v)s+=a*a;if(c===p)return ld+n*Math.log(2*Math.PI)+s-W.reduce((a,b)=>a+0*b,0);const m=Math.sqrt(s);cols.push(v.map(a=>a/m))}}};
for(let it=0;Date.now()-t0<secs*1000;it++){const u=rng(S*1e6+it);const G=5+u.i(4),n=G*(2+u.i(3))+u.i(5),g=Array.from({length:n},(_,i)=>i%G),H=3+u.i(3),h=g.map(()=>u.i(H));
 const s0=u.pick([0,.3,1,3]),s1=u.pick([0,.3,1]),b0=g.map(()=>u.n()*s0),b1=g.map(()=>u.n()*s1),bh=g.map(()=>u.n());const x=g.map(()=>u.n()*(u()<.05?6:1)),W=g.map(()=>it%5===4?u.pick([.5,1,3]):1);
 const y=g.map((q,i)=>1+b0[q]+(.5+b1[q])*x[i]+(it%4===1?bh[h[i]]:0)+u.n()*(u()<.05?5:1));const kind=u.i(4);
 const one=x.map(()=>[1]),ox=x.map(v=>[1,v]),xx=x.map(v=>[v]);const [fo,terms]=[['y~x+(x|g)',[{Z:ox,g}]],['y~x+(x|g)',[{Z:ox,g}]],['y~x+(1|g)+(1|h)',[{Z:one,g},{Z:one,g:h}]],['y~x+(x||g)',[{Z:one,g},{Z:xx,g}]]][kind];
 const d={y,x,w:W,g:g.map(q=>'g'+q),h:h.map(q=>'h'+q)};const o={REML:false,...(it%5===4?{weights:W}:{})};const f=tr(()=>N.lmer(fo,d,o));if(f.err){inc('fiterr');continue}
 const T=performance.now();const ci=tr(()=>N.confintLmer(f));const ms=performance.now()-T;mx=Math.max(mx,ms);inc('ms',ms);if(ci.err){inc('cierr '+ci.err.slice(0,60));continue}inc('all');if(f.singular)inc('singular');
 if(old){const T2=performance.now();tr(()=>O.confintLmer(O.lmer(fo,d,o)));inc('oldms',performance.now()-T2)}
 // terms order of the fit
 const ord=f.varCorr.map(v=>terms.find(t=>(v.group==='h')===(t.g===h)&&t.Z[0].length===v.columns.length&&(v.columns.length===2||(v.columns[0]==='x')===(t.Z===xx))));
 const X=ox;const L=like(y,X,ord,W);const names=[];ord.forEach((t,k)=>{t.Z[0].forEach((_,i)=>names.push(['sd',k,i]));if(t.Z[0].length===2)names.push(['cor',k])});names.push(['sigma']);names.push(['b',0],['b',1]);
 const hat=[];f.varCorr.forEach(v=>{hat.push(...v.sd);if(v.sd.length===2)hat.push(Number.isFinite(v.corr[1][0])?v.corr[1][0]:0)});hat.push(f.sigma);
 const LW=W.reduce((s,w)=>s+0*Math.log(w),0);
 const prof=(j,val)=>{const nm0=names[j];let LL=L;if(nm0[0]==='b')LL=like(y.map((v,i)=>v-val*X[i][nm0[1]]),X.map(r=>[r[1-nm0[1]]]),ord,W);
  const free=hat.map((_,i)=>i).filter(i=>i!==j);const F=p=>{const q=hat.slice();free.forEach((i,a)=>q[i]=names[i][0]==='cor'?Math.tanh(p[a]):Math.exp(p[a]));if(j<hat.length)q[j]=val;let a=0;const cov=ord.map(t=>{if(t.Z[0].length===1)return[[q[a++]**2]];const [u0,u1,c]=[q[a],q[a+1],q[a+2]];a+=3;return[[u0*u0,c*u0*u1],[c*u0*u1,u1*u1]]});return LL(cov,q[a])+LW};
  let best=Infinity;for(let s=0;s<4;s++){const p0=free.map(i=>{const h=hat[i];return names[i][0]==='cor'?(s?Math.atanh(u()*1.8-.9):Math.atanh(Math.max(-.95,Math.min(.95,h)))):Math.log(Math.max(h,.1)*(s?u.pick([.3,1,3]):1))});const m=nm(F,p0,.4,250);const m2=nm(F,m.x,.1,250);best=Math.min(best,m2.f)}return best};
 const base=f.deviance;const j0=u.i(names.length);for(const j of [j0,(j0+1+u.i(names.length-1))%names.length])for(const side of ['lower','upper']){const v=ci[side][j];if(Number.isNaN(v)){inc('NaN '+names[j][0]);if(sh++<12)console.log('NaN',it,fo,names[j],side,n,G,f.theta);continue}
  if((names[j][0]==='sd'&&v===0)||(names[j][0]==='cor'&&Math.abs(v)===1)){const p=prof(j,v===0?1e-4:v*.9999)-base;inc(p<3.86?'border ok':'border wrong');if(p>=3.86&&sh++<12)console.log('BORDER',it,fo,names[j],side,v,p,n,G,f.theta);continue}
  const p=prof(j,v)-base;inc('lim');if(p<3.8405){inc('NARROW '+names[j][0]);if(sh++<12)console.log('NARROW',it,fo,names[j],side,v,p,n,G,f.theta)}else if(p>3.85)inc('ref worse (NM not converged) '+names[j][0])}}
for(const k in st)st[k]=Math.round(st[k]);console.log(JSON.stringify(st),'max ms',Math.round(mx));
