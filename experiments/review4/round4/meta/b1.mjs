import * as N from '../lib/new.mjs';import * as M from '../lib/mid.mjs';import * as O from '../lib/old.mjs';import {rng,LL} from './h.mjs';
const run=(L,...a)=>{const t=performance.now();try{const f=L.rmaMv(...a);return {ll:+f['fit.stats'][f.method].ll.toFixed(6),tau2:f.tau2.map(z=>+z.toFixed(4)),rho:f.rho.map(z=>+z.toFixed(4)),beta:f.beta.map(z=>+z.toFixed(5)),se:f.se.map(z=>+z.toFixed(5)),ms:Math.round(performance.now()-t)}}catch(e){return e.message+' '+Math.round(performance.now()-t)+'ms'}};
// A: outcomes 1-2 and 2-3 occur together, 1-3 never
{const R=rng(5),y=[],v=[],a=[],o=[];for(let s=0;s<16;s++){const u=R.n()*.5;const pr=s%2?['A','B']:['B','C'];for(const q of pr){const vv=.03+.05*R.u();y.push(.2+u+.1*R.n()+Math.sqrt(vv)*R.n());v.push(vv);a.push(q);o.push('s'+s)}}
 for(const rho of [undefined,[.9,null,.9],[.8,null,.8],[.9,null,null],[.9,.8,.9],[.7,null,.7]]){console.log('A rho',JSON.stringify(rho));for(const [n,L] of [['new',N],['mid',M],['old',O]])console.log('  ',n,JSON.stringify(run(L,y,v,{mods:'~ a',random:'~ a | o',struct:'UN',data:{a,o},...(rho?{rho}:{})})))}
 // dense likelihood
}
// B: CS / HCS fixed rho
{const R=rng(9),y=[],v=[],a=[],o=[];for(let s=0;s<12;s++){for(const q of (s%2?['A','B']:['C','D'])){const vv=.03+.05*R.u();y.push(.2+.4*R.n());v.push(vv);a.push(q);o.push('s'+s)}}
 for(const [st,rho] of [['CS',-1/3],['CS',-.333333],['CS',-.3334],['CS',-.5],['HCS',-.5],['AR',-1],['AR',1],['CS',1],['HAR',-.7]]){console.log('B',st,rho);for(const [n,L] of [['new',N],['mid',M],['old',O]])console.log('  ',n,JSON.stringify(run(L,y,v,{random:'~ a | o',struct:st,data:{a,o},rho})))}}
// C: timing
{const R=rng(3);for(const [J,m] of [[2,12],[2,60],[3,20],[3,60],[4,25],[4,60],[5,30],[6,30]]){const y=[],v=[],a=[],o=[],x=[];for(let s=0;s<m;s++){const u=R.n()*.4,X=R.i(1990,2020);for(let j=0;j<J;j++){if(J>2&&R.u()<.2)continue;const vv=.02+.05*R.u();y.push(.2+u+.2*R.n()+Math.sqrt(vv)*R.n());v.push(vv);a.push('o'+j);o.push('s'+s);x.push(X)}}
 for(const st of ['UN','CS','HCS'])console.log('C',st,J,'k',y.length,...[['new',N],['mid',M],['old',O]].map(([n,L])=>{const r=run(L,y,v,{mods:'~ x',random:'~ a | o',struct:st,data:{a,o,x}});return n+' '+r.ll+' '+r.ms+'ms |'}))}}
