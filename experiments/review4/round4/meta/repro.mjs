import * as N from '../lib/new.mjs';import * as M from '../lib/mid.mjs';import * as O from '../lib/old.mjs';
const y=[.1,.35,.2, .6,.75,.7, -.2,.05,.4, .3,.2,.55, .5,.9,.65, -.1,.3,.1, .4,.35,.8, .15,.1,.25],v=y.map((_,i)=>[.02,.03,.04][i%3]),a=y.map((_,i)=>'abc'[i%3]),o=y.map((_,i)=>'s'+Math.floor(i/3));
const base={mods:'~ a',random:'~ a | o',struct:'UN',data:{a,o}};
const f=N.rmaMv(y,v,base);console.log('rho',f.rho,f['fit.stats'].REML.ll);
for(const [n,L] of [['new',N],['mid',M],['old',O]])for(const rho of [f.rho,f.rho.map(r=>+r.toFixed(4))])try{console.log(n,L.rmaMv(y,v,{...base,rho})['fit.stats'].REML.ll)}catch(e){console.log(n,e.message)}
// outcomes a and c never in one study
const k=y.map((_,i)=>i).filter(i=>Math.floor(i/3)%2?i%3!==0:i%3!==2),s=q=>k.map(i=>q[i]);const b2={...base,data:{a:s(a),o:s(o)}};
for(const [n,L] of [['new',N],['mid',M],['old',O]])for(const rho of [undefined,[.9,null,.9],[.9,.8,.9]])try{const g=L.rmaMv(s(y),s(v),rho?{...b2,rho}:b2);console.log(n,JSON.stringify(rho),g['fit.stats'].REML.ll,JSON.stringify(g.rho),JSON.stringify(g.beta))}catch(e){console.log(n,JSON.stringify(rho),e.message)}
