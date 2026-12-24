import * as N from '../lib/new.mjs';import {rng} from './h.mjs';import {maxOwn} from './g.mjs';
const J=3,m=10,R=rng(J*100+m),y=[],v=[],a=[],o=[];for(let q=0;q<m;q++){const u=R.n()*.4,w=R.n()*.25;for(let j=0;j<J;j++){const vv=.02+.06*R.u();y.push(.3+.1*j+u+w*(j-1)+.1*R.n()+Math.sqrt(vv)*R.n());v.push(vv);a.push(j);o.push(q);R.n()}}
const V=v.map((_,i)=>v.map((_,k)=>i===k?v[i]:o[i]===o[k]?.5*Math.sqrt(v[i]*v[k]):0));const D={k:30,V,sig:[],terms:[{struct:'UN',lev:[0,1,2],in:a,out:o}],y,X:a.map(j=>[1,+(j===1),+(j===2)]),reml:true};
const f=N.rmaMv(y,V,{mods:'~ a',random:'~ a | o',struct:'UN',data:{a:a.map(j=>'abc'[j]),o}});const cut=f['fit.stats'].REML.ll-1.920729;
for(const x of [.05,.0264,0,-.05,-.1273,-.14])console.log(x,maxOwn(D,{sigma2:[],terms:[{t:[null,null,null],r:[x,null,null]}]},rng(1),{starts:10}).ll-cut,N.profileRmaMv(f,{rho:1,steps:[x]}).ll[0]-cut);
