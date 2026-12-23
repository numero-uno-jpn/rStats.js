// node big.mjs seed secs [bundle]: lmer of small random models at origins 0, 100, 1000, 45000 and several units, weighted or not, against
// the criterion of lib.mjs (whitening within groups); (x|g) at every origin and unit against itself at origin 0
import {N,M,O,rng,tr,crit,gmin} from './lib.mjs';
const L={mid:M,old:O}[process.argv[4]]??N;const secs=+process.argv[3],t0=Date.now(),st={},inc=k=>st[k]=(st[k]||0)+1;let sh=0;const S=+process.argv[2];
const say=(...a)=>{if(sh++<8)console.log(...a.map(v=>typeof v==='object'?JSON.stringify(v):v))};
for(let it=0;Date.now()-t0<secs*1000;it++){const u=rng(S*1e6+it);const G=3+u.i(6),n=G+1+u.i(10),W=u()<.5,g=Array.from({length:n},(_,i)=>i<G?i:u.i(G)),x0=g.map(()=>u.n()*(u()<.12?20:1)),x1=g.map(()=>u.n()),y=g.map(()=>u.n()*(u()<.12?15:1)),w=g.map(()=>W?u.pick([.1,1,2,30]):1);
 const or=u.pick([0,100,1000,45000]),un=u.pick([1,1,1e-3,1e3,.37]),x=x0.map(v=>(v+or)*un);const fo=u.pick(['y~x+(0+x|g)','y~x+x1+(0+x|g)','y~x+x1+(1|g)','y~x+(1|g)','y~x+(x|g)']),reml=u()<.5;const d={y,x,x1,g:g.map(String)},o={REML:reml,...(W?{weights:w}:{})};
 const a=tr(()=>L.lmer(fo,d,o));inc('all');if(a.err&&!/without bound/.test(a.err)){inc(/number of obs/.test(a.err)?'too few rows':'other error: '+a.err.slice(0,60));continue}
 if(fo.includes('(x|')){const b=tr(()=>L.lmer(fo,{...d,x:x0},o));inc('(x|g)');if(!!a.err!==!!b.err){inc('(x|g): error at one origin only');say(it,fo,or,un,n,G,a.err?'ERR':a.logLik,b.err?'ERR':b.logLik)}else if(!a.err&&Math.abs(a.logLik-b.logLik+0)>1e-5*Math.max(1,Math.abs(a.logLik))+0){const dl=reml?0:0;const k=reml?Math.log(un):0;if(Math.abs(a.logLik-b.logLik+k)>1e-5*Math.max(1,Math.abs(a.logLik))&&Math.abs(a.logLik-b.logLik-k)>1e-5*Math.max(1,Math.abs(a.logLik))){inc('(x|g): other logLik');say(it,fo,or,un,n,G,reml,a.logLik,b.logLik,a.theta,b.theta)}}if(a.err)inc('error');if(!a.err&&a.sigma<1e-7)inc('sigma<1e-7');continue}
 const z=fo.includes('0+')?x:x.map(()=>1);const big=Math.sqrt(z.reduce((s,v)=>s+v*v,0)/n);const X=x.map((v,i)=>fo.includes('x1')?[1,(v/un-or),x1[i]]:[1,(v/un-or)]);const zn=z.map(v=>v/big);const c=crit(y,X,zn,g,w,reml);
 const m=gmin(c);const f1=c(1e4),f2=c(1e6);const falls=f2<f1-1e-3;
 if(a.err){inc('error');if(!falls&&m.edge)inc('error, falls to a plateau (no minimum)');else if(!falls){inc('ERROR WHERE BOUNDED');say(it,fo,or,un,n,G,'min',m,f1,f2)}else if(m.f<f1-1e-3&&m.theta<1e3){inc('error, a local minimum below the plateau');say('LOC',it,fo,or,un,n,G,m,f1,f2)}continue}
 if(a.sigma<1e-7){inc('sigma<1e-7');say('SIG',it,fo,or,a.sigma)}
 const f=c(a.theta[0]*big);if(falls)inc('local minimum returned where it falls');
 if(f>m.f+1e-5*Math.max(1,Math.abs(m.f))){if(m.theta>5e3&&falls)inc('  (the lower one is the fall)');else{inc('HIGHER THAN THE MINIMUM');say('HI',it,fo,or,un,n,G,reml,W,a.theta[0]*big,f,m)}}else inc('ok')}
console.log(JSON.stringify(st));
