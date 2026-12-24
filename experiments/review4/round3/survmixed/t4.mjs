import {N,M,O,rng,tr} from './lib.mjs';
const t0=Date.now(),st={},inc=k=>st[k]=(st[k]||0)+1;const S=+process.argv[2];let sh=0;
const rel=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(v-b[i])/(1e-9+Math.max(Math.abs(v),Math.abs(b[i])))));
for(let it=0;Date.now()-t0<52000;it++){const u=rng(S*1e6+it);const G=3+u.i(8),n=15+u.i(40);const g=Array.from({length:n},(_,i)=>i<G?i:u.i(G)),h=g.map(()=>u.i(4));const f=g.map(()=>u.pick(['a','b','c']));
 const x=g.map(()=>u.n()*(u()<.05?8:1)),x2=g.map((_,i)=>u()*3+.3*x[i]);const s0=u.pick([0,.3,2]),s1=u.pick([0,.3,2]);const b0=g.map(()=>u.n()*s0),b1=g.map(()=>u.n()*s1);
 const y=g.map((q,i)=>50+b0[q]+(1+b1[q])*x[i]+u.n());const w=g.map(()=>.3+2*u());
 const fo=u.pick(['y~x+(1|g)','y~x+I(x^2)+f+(1|g)','y~x*f+(1|g)','y~x+(0+x|g)','y~x+x2+(x|g)','y~x+(1|g)+(1|h)','y~x+(x||g)','y~x*x2+(1|g)']);const reml=u()<.5,opt=u()<.3?{REML:reml,weights:w}:{REML:reml};
 const d={y,x,x2,f,g:g.map(q=>'g'+q),h:h.map(q=>'h'+q)};
 const fit=(D,dd,ff=fo,o=opt)=>tr(()=>{const r=D.lmer(ff,dd,o);const s=D.lmerSummary(r);return{L:r.logLik,th:r.theta,b:r.fixef,se:r.coefTable.stdError,df:s.df,nm:r.fixefNames,sing:r.singular,p:r.fitted,m:r.messages,re:r.ranef}});
 const a=fit(N,d),c=fit(O,d);inc('all');if(it===0)console.log(Object.keys(a),a.df);
 if(a.err||c.err){inc('err '+a.err+' / '+c.err);if(!c.err&&sh++<5)console.log('newerr',it,fo,a.err);continue}
 if(a.L<c.L-1e-7){inc('L worse than old');console.log('worse',it,fo,a.L,c.L)}else if(a.L>c.L+1e-6)inc('L better');else{const e=[rel(a.b,c.b),rel(a.se,c.se),rel(a.df,c.df),rel(a.p,c.p)];if(Math.max(...e)>1e-5){inc('differs from old');if(sh++<8)console.log('dif',it,fo,reml,e.map(v=>v.toExponential(1)).join(' '),a.th,c.th,a.L-c.L,a.df,c.df)}}
 // invariance
 const sh2=u.pick([10,2000,45000,1e6]);const names=['x+c','x*1e4','x*1e-5','rows','y*1e5'];const inter=/x\*|I\(/.test(fo);
 const rev=k=>k.slice().reverse();
 const alt=[/\(0\+x|x\|\|/.test(fo)?null:[{...d,x:x.map(v=>v+sh2)},opt,1],[{...d,x:x.map(v=>v*1e4)},opt,1e4],[{...d,x:x.map(v=>v*1e-5)},opt,1e-5],[Object.fromEntries(Object.entries(d).map(([k,v])=>[k,rev(v)])),opt.weights?{...opt,weights:rev(w)}:opt,1],[{...d,y:y.map(v=>v*1e5)},opt,1]];
 alt.forEach((q,k)=>{if(!q)return;const b=fit(N,q[0],fo,q[1]);const nm=names[k];if(b.err){inc('ALT err '+nm);if(sh++<8)console.log('alterr',it,fo,nm,sh2,b.err);return}
  const j=a.nm.indexOf('x');const last=a.nm.length-1;const ok=k===0&&inter?last:j; // coefficient whose t is invariant
  let ta=a.b[ok]/a.se[ok],tb=b.b[ok]/b.se[ok];const dl=k===4?0:0;const df=Math.abs(a.df[ok]-b.df[ok])/a.df[ok],pr=rel(a.p,(k===3?rev(b.p):k===4?b.p.map(v=>v/1e5):b.p));
  if(Math.abs(ta-tb)>1e-4*Math.max(1,Math.abs(ta))||df>1e-3||pr>1e-5){inc('INV '+nm+' '+fo);if(sh++<14)console.log('INV',it,fo,reml,nm,sh2,'t',ta,tb,'df',a.df[ok],b.df[ok],'pr',pr,'th',a.th,b.th,a.L,b.L)}});
}console.log(st)
