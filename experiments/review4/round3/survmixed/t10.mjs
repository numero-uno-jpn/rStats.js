import {N,M,O,rng,tr} from './lib.mjs';const S=+process.argv[2],kind=process.argv[3],t0=Date.now(),st={};const inc=k=>st[k]=(st[k]||0)+1;let sh=0;
for(let it=0;Date.now()-t0<48000;it++){const u=rng(S*1e6+it);const G=5+u.i(8),n=G*(5+u.i(6));const g=Array.from({length:n},(_,i)=>i%G),s0=u.pick([.3,1]),s1=u.pick([.2,.7]),b=Array.from({length:G},()=>u.n()*s0),b1=Array.from({length:G},()=>u.n()*s1),x=g.map(()=>Math.round(u.n()*256)/256);
 const eta=g.map((q,i)=>.3+b[q]+(.5+b1[q])*x[i]);const y=kind==='lmer'?eta.map(e=>e+u.n()):eta.map(e=>+(u()<1/(1+Math.exp(-e))));const d={y,x,g:g.map(String)};
 const slope=u()<.75;const re=slope?'(x|g)':'(1|g)';const target=u.pick(['x','(Intercept)']);
 const fit=(D,fo,off,s)=>kind==='lmer'?D.lmer(fo,d,{REML:false,offset:off,...(s?{start:s}:{})}):D.glmer(fo,d,{family:'binomial',offset:off,...(s?{start:s}:{})});
 const zero=y.map(()=>0);const f=tr(()=>fit(N,'y~x+'+re,zero));if(f.err){inc('fiterr');continue}
 const lim=D=>tr(()=>{const q=(kind==='lmer'?D.confintLmer:D.confintGlmer)(fit(D,'y~x+'+re,zero),{parm:target});return[q.lower[0],q.upper[0]]});
 const T1=performance.now();const a=lim(N);st.ms=(st.ms||0)+Math.round(performance.now()-T1);let m={err:1},o={err:1};if(a.err){inc('cierr');continue}inc('all');const sing=f.singular??f.messages.length>0;if(sing)inc('singular');
 const prof=v=>{const off=target==='x'?x.map(t=>v*t):x.map(()=>v);const r=[undefined,...(slope?[[1,0,.1],[.5,.5,.5],[1,-.5,0.2]]:[[.5],[1.5]])].map(s=>tr(()=>fit(N,(target==='x'?'y~1+':'y~0+x+')+re,off,s))).filter(r=>!r.err);return Math.min(...r.map(r=>-2*(r.logLik-f.logLik)))};
 [0,1].forEach(i=>{const p=prof(a[i]);if(Number.isNaN(a[i])){inc('NaN');return}inc('lim');if(p<3.80){inc('new too narrow');if(o.err===1){o=lim(O);m=lim(M)}if(p<3.5)inc('  by a lot');const po=o.err?NaN:prof(o[i]),pm=m.err?NaN:prof(m[i]);if(po>3.8)inc('  old right');if(pm>3.8)inc('  mid right');if(sh++<10)console.log(it,re,target,['lo','up'][i],'sing',sing,f.theta.map(v=>+v.toFixed(3)),'new',a[i],p.toFixed(3),'mid',m[i],pm.toFixed(3),'old',o[i],po.toFixed(3))}else if(!o.err){const po=prof(o[i]);if(po<3.8)inc('old narrow, new right')}});
}console.log(st)
