import {N,M,O,rng,tr} from './lib.mjs';
const st={};let sh=0;
for(const m of [0,5,30,100,1000])for(let it=0;it<150;it++){const u=rng(it+77);const G=4+u.i(8),n=G+1;const g=Array.from({length:n},(_,i)=>i<G?i:u.i(G));const x=g.map(()=>u.n()*3+m),y=g.map(q=>u.n());
 const d={y,x,g:g.map(String)};for(const fo of ['y~x+(0+x|g)']){const [a,b,c]=[N,M,O].map(D=>tr(()=>D.lmer(fo,d,{REML:false})));
 const k=v=>v.err?(/without bound/.test(v.err)?'UNB':'noconv'):'fit'+(v.theta[0]>1e4?'BIG':v.messages.length+v.warnings.length?'(msg)':'');
 const key=[m,'old '+k(c),'mid '+k(b),'new '+k(a)].join();st[key]=(st[key]||0)+1;if(c.err&&!a.err&&sh++<5)console.log(m,it,fo,a.theta,a.logLik,a.sigma,a.varCorr[0].sd,a.fixef,JSON.stringify(d))}}
console.log(st)
