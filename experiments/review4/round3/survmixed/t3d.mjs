import {N,M,O,rng,tr} from './lib.mjs';import {dense,nm} from './dense.mjs';
const t0=Date.now(),st={},inc=k=>st[k]=(st[k]||0)+1;const S=+process.argv[2],only=process.argv[3]?process.argv[3].split(',').map(Number):undefined;let sh=0;const big=+process.argv[4]||0;
for(let it=0;Date.now()-t0<50000;it++){if(only){if(it>=only.length)break}const id=only?only[it]:it;const u=rng(S*1e6+id);
 const G=3+u.i(6);const n=big?20+u.i(30):Math.max(G+3,8+u.i(14));const g=Array.from({length:n},(_,i)=>i%G),H=3+u.i(3),h=g.map(()=>u.i(H));const x=g.map(()=>u.n()*(u()<.12?15:1)),A=g.map(()=>u.i(2));if(!A.includes(1))A[0]=1;if(!A.includes(0))A[0]=0;
 const b0=g.map(()=>u.n()*u.pick([0,1,3])),b1=g.map(()=>u.n()*u.pick([0,1,3])),bh=g.map(()=>u.n()*2);
 const y=g.map((q,i)=>b0[q]+b1[q]*x[i]+bh[h[i]]*(u()<.5)+u.n()*(u()<.1?8:1));
 const kind=u.i(6);const reml=u()<.5;const X=y.map((_,i)=>[1,x[i]]);const one=y.map(()=>[1]),xx=x.map(v=>[v]),ox=x.map(v=>[1,v]);
 const [fo,terms,XX]=[['y~x+(x|g)',[{Z:ox,g}],X],['y~x+(1|g)+(0+x|g)',[{Z:one,g},{Z:xx,g}],X],['y~x+(1|g)+(1|h)',[{Z:one,g},{Z:one,g:h}],X],['y~1+(x|g)+(1|h)',[{Z:ox,g},{Z:one,g:h}],one],['y~x+(1|g)+(1|g:h)',[{Z:one,g},{Z:one,g:g.map((q,i)=>q+':'+h[i])}],X],['y~x+(x||g)+(1|h)',[{Z:one,g},{Z:xx,g},{Z:one,g:h}],X]][kind];
 const d={y,x,g:g.map(q=>'g'+q),h:h.map(q=>'h'+q)};const [a,b,c]=[N,M,O].map(D=>tr(()=>D.lmer(fo,d,{REML:reml})));inc('all');
 if(a.err){inc('new '+a.err.slice(6,40)+(c.err?' old err':' OLD FITS'));if(!c.err&&sh++<6)console.log('ERR',id,fo,n,G,reml,a.err,c.theta,c.logLik);continue}
 const nmT=t=>{const c=t.Z[0].length;return (t.g===h?'h':t.g===g?'g':':')+(c===2?'2':t.Z===xx?'x':'1')};const pool=[...terms];const ord=a.varCorr.map(v=>{const k=(v.group==='h'?'h':v.group==='g'?'g':':')+(v.columns.length===2?'2':v.columns[0]==='x'?'x':'1');const i=pool.findIndex(t=>nmT(t)===k);return pool.splice(i,1)[0]});const f=dense(y,XX,ord,reml);const v=reml?a.REMLcrit:a.deviance,own=f(a.theta);if(Math.abs(own-v)>1e-5*Math.max(1,Math.abs(v))){inc('crit mismatch');if(sh++<6)console.log('MM',id,fo,own,v,a.theta)}
 const vo=c.err?NaN:reml?c.REMLcrit:c.deviance,vm=b.err?NaN:reml?b.REMLcrit:b.deviance;
 if(v>vo+1e-6){inc('new above old');if(sh++<9)console.log('REG',id,fo,n,G,reml,v,vo,a.theta,c.theta)}if(v>vm+1e-6){inc('new above mid');if(sh++<9)console.log('REGM',id,fo,v,vm)}if(vo>v+1e-5)inc('new below old');if(vm>v+1e-5)inc('new below mid');
 console.log('DD',id,fo,reml,JSON.stringify(d),'new',a.theta,v,'mid',b.err??[b.theta,vm],'old',c.err??[c.theta,vo],[1,1e1,1e2,1e3,1e4].map(m=>f((c.theta??a.theta).map(t=>t*m))));
 const k=a.theta.length;let best={f:v,x:a.theta};const starts=[];for(let q=0;q<(big?6:14);q++)starts.push(a.theta.map(()=>u.pick([.1,.5,2,10])*(u()<.5?-1:1)));
 for(const s of starts){const m=nm(f,s,.6,200);if(m.f<best.f-1e-3&&Math.max(...m.x.map(Math.abs))<200){const e=nm(f,m.x,.1,400);best=e}}
 if(best.f<v-1e-3&&Math.max(...best.x.map(Math.abs))<300){inc('NOTGLOBAL '+fo);if(vo>v-1e-5&&0);if(sh++<9)console.log('NG',id,fo,'n',n,'G',G,reml,v,a.theta,best,'old',vo,'mid',vm)}
}console.log(st)
