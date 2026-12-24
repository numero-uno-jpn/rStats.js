import {N,O,rng,tr,inv,rel} from './h.mjs';
const TE=[.1,.5,.9,.2,.7,1.1,.4,.8],se=[.14,.22,.17,.2,.14,.24,.17,.22],g=['a','a','a','a','b','b','b','b'];
for(const [o,so] of [[{},{}],[{methodRandomCi:'HK',levelMa:.9},{}],[{methodRandomCi:'HK'},{methodRandomCi:'classic'}]]){const m=N.metagen(TE,se,o);const s=N.metaSubgroup(m,g,r=>N.metagen(r.map(i=>TE[i]),r.map(i=>se[i]),o),{tauCommon:true,...so});console.log(JSON.stringify(s,(k,v)=>k==='dataUsage'||k==='fits'?undefined:v).slice(0,1500))}
// regtest with moderators vs lm-like by rma
const R=rng(3);let c={};const note=(k,s)=>{c[k]=(c[k]||0)+1;if(c[k]<=2)console.log(k,s)};
for(let q=0;q<150;q++){const k=R.i(7,15);const v=Array.from({length:k},()=>Math.exp(R.n()-2)),x=v.map(()=>R.i(1990,2020)),y=v.map((z,i)=>.02*(x[i]-2005)+Math.sqrt(z)*R.n());
 for(const model of ['rma','lm'])for(const predictor of ['sei','vi','ni','ninv','sqrtni']){const ni=v.map(z=>Math.round(4/z+3));const cc=[1e-6,1e3,1e6][q%3];const F=(o,u,l=N)=>tr(()=>l.regtest(l.rma(y.map(z=>z*u),v.map(z=>z*u*u),{mods:x.map(z=>z-o),method:'DL'}),{model,predictor,ni}));const a=F(0,1),b=F(2005,1),d=F(2005,cc);const z=f=>f.zval??f.statistic??f.stat;
 if(typeof a==='string'||typeof b==='string'){if(a!==b)note('regtest '+model+predictor+a,'');continue}
 if(q===0&&predictor==='sei')console.log(model,Object.keys(b).join(),z(b));
 if(!(Math.abs(z(a)-z(b))<1e-5))note(`regtest origin ${model} ${predictor}`,JSON.stringify([z(a),z(b)]));if(!(Math.abs(z(d)-z(b))<1e-5))note(`regtest units ${model} ${predictor}`,JSON.stringify([cc,z(d),z(b),a.fit?.tau2]));
 const o=F(2005,1,O);if(typeof o!=='string'&&!(Math.abs(z(o)-z(b))<1e-6))note(`regtest old ${model} ${predictor}`,JSON.stringify([z(o),z(b)]))}}
console.log(c);
// metareg level, vector, matrix
const m=N.metagen(TE,se,{levelMa:.9,methodRandomCi:'HK'});const a=N.metareg(m,[1,2,3,4,5,6,7,9]),b=N.metareg(m,[1,2,3,4,5,6,7,9].map(z=>[z])),r=N.rma(TE,se.map(s=>s*s),{mods:[1,2,3,4,5,6,7,9],level:90,test:'knha'});console.log(a['ci.lb'],b['ci.lb'],r['ci.lb'],a.level);
// levelMa .5 -> level 50 ; .99 ; .004 (metaforLevel quirk)
for(const L of [.5,.4,.99,.995,.005]){const mm=N.metagen(TE,se,{levelMa:L});const f=N.metareg(mm,[1,2,3,4,5,6,7,9]);const half=(f['ci.ub'][1]-f['ci.lb'][1])/2/f.se[1];console.log(L,half,N.qnorm(.5+L/2))}
for(const d of [[1,NaN,3,4,5,6,7,9],['1','','3',4,5,6,7,9],[1,null,3,4,5,6,7,9]]){const f=tr(()=>N.metareg(m,d));console.log(typeof f==='string'?f:[f.k,f.beta.rows.flat(),f.warnings])}
