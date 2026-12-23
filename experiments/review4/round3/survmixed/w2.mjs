import {N,M,O,rng,tr,crit,gmin} from './lib.mjs';
const t0=Date.now(),st={},inc=k=>st[k]=(st[k]||0)+1;let sh=0;const u=rng(+process.argv[2]);
while(Date.now()-t0<50000){const G=3+u.i(6),n=G+1+u.i(6),W=u()<.5,g=Array.from({length:n},(_,i)=>i<G?i:u.i(G)),x=g.map(()=>u.n()*(u()<.12?20:1)),x1=g.map(()=>u.n()),y=g.map(()=>u.n()*(u()<.12?15:1)),w=g.map(()=>W?u.pick([.1,1,2,30]):1);const fo=u.pick(['y~x+(0+x|g)','y~x+x1+(0+x|g)','y~x+x1+(1|g)','y~x+(1|g)']),reml=u()<.5;const d={y,x,x1,g:g.map(String)},o={REML:reml,...(W?{weights:w}:{})};
 const a=tr(()=>N.lmer(fo,d,o)),b=tr(()=>O.lmer(fo,d,o));inc('all');if(!b.err&&a.err){inc('old fits, new error');const z=fo.includes('0+')?x:x.map(()=>1);const c=crit(y,x.map((v,i)=>fo.includes('x1')?[1,v,x1[i]]:[1,v]),z,g,w,reml);const m=gmin(c);const far=c(1e5),far2=c(1e6);const wrong=m.f<far-1e-3&&m.f<far2-1e-3;inc(wrong?'  a proper minimum: error wrong':'  plateau or unbounded');if(wrong&&sh++<6)console.log(fo,reml,W,n,G,a.err.slice(0,50),b.theta,b.logLik,'brute',m.theta,-m.f/2,'at 1e5',-far/2,'mid',tr(()=>M.lmer(fo,d,o)).err?.slice(0,40),W?'':JSON.stringify(d))}
 if(b.err&&!a.err)inc('new fits, old error')}
console.log(st)
