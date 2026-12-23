import * as I from './int.mjs';import {rng} from './lib.mjs';
const S=+process.argv[2],nr=process.argv[3]||'small',secs=+process.argv[4]||50,D=(process.argv[5]||'4').split(',').map(Number);const t0=Date.now(),st={};const inc=(k,v=1)=>st[k]=(st[k]||0)+v;let shown=0;
const F=['y~x+(x|g)','y~1+(x|g)','y~x+x2+(x+x2|g)','y~x+(1|g)+(1|h)','y~x+(1|g)+(1|g:h)','y~1+(x|g)+(1|h)','y~x+(x||g)'];
for(let it=0;Date.now()-t0<secs*1000;it++){const u=rng(S*1e6+it);const fo=F[it%7];const G=3+u.i(6);const n=nr==='small'?Math.max(G+3,8+u.i(16)):20+u.i(40);
 const g=Array.from({length:n},(_,i)=>i%G),H=3+u.i(3),h=g.map(()=>u.i(H)),x=g.map(()=>u.n()*(u()<.1?15:1)),x2=g.map(()=>u.n());
 const b0=g.map(()=>u.n()*u.pick([0,1,3])),b1=g.map(()=>u.n()*u.pick([0,1,3])),bh=g.map(()=>u.n()*2),out=u.pick([0,.1]);
 const y=g.map((q,i)=>b0[q]+b1[q]*x[i]+bh[h[i]]*(it%2)+u.n()*(u()<out?8:1));
 let s;try{s=I.mixedModelStructure(fo,{y,x,x2,g:g.map(q=>'g'+q),h:h.map(q=>'h'+q)})}catch{continue}
 const reml=u()<.5;const N=I.normalised(s).structure,parts=I.criterionParts(N,reml);if(I.growthOfCriterion(N,reml,parts)!=='rises'){inc('skip');continue}
 const c=I.criterionOf(N,reml,undefined,parts);let best=Infinity,bt;const nd=nr==='small'?30:18;
 for(let q=0;q<nd;q++){const s0=N.theta.map((_,j)=>(N.lower[j]===0?1:u.n())*u.pick([.3,1,3,10,40]));const e=I.descend(c,s0,[],v=>v);if(e&&e.f<best){best=e.f;bt=e.theta}}
 inc('all '+fo);
 // the first minimisation of lmer and the search
 const t1=performance.now();
 let known;try{const e=I.minimiseWithRestarts(I.problemOf(N,c),N.theta,N.terms.map(t=>Array.from({length:t.columns.length*(t.columns.length+1)/2},(_,i)=>t.thetaOffset+i)));known={theta:e.theta,f:e.f}}catch{}
 st.tf=(st.tf||0)+performance.now()-t1;if(known&&known.f>best+1e-4)inc('first misses '+fo);
 for(const d of D){I.TUNE.descents=d;const t2=performance.now();const l=I.lowerMinimum(N,reml,known,{parts});st['ts'+d]=(st['ts'+d]||0)+performance.now()-t2;const f=l?c(l,false).f:known?.f??Infinity;
 if(f>best+1e-4){inc('MISS'+d+' '+fo);if(d===D[D.length-1]&&shown++<8)console.log(it,fo,n,G,reml,f-best,bt.map(v=>+v.toFixed(2)),known?.theta.map(v=>+v.toFixed(2)))}if(best>f+1e-4)inc('better than ref')}}
for(const k in st)st[k]=Math.round(st[k]);console.log(nr,JSON.stringify(st));
