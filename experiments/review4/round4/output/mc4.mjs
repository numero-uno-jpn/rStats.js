import {N,M,O} from './c.mjs';
const x=[5,11,3,6,3,1,9,4,5,8,8,8,5,9,1,3,1,10,4,7,9,3,4,7,3,10,2,4,6,10],y=[5,11,3,5,3,2,9,4,5,8,8,8,5,10,1,4,1,10,4,7,9,4,4,6,3,11,2,4,5,10];
for(const [k,L] of Object.entries({N,M,O})){const a=L.mcreg(x,y,{methodCi:"bootstrap",methodBootstrapCi:"BCa",rngSeed:3,nsamples:499});const B=a.bootstrap.slope;console.log(k,a.slope,a.intercept.confInt,B.filter(v=>v<1-1e-9).length,B.filter(v=>v>1+1e-9).length,B.length,B.filter(v=>v<a.slope.estimate).length)}
console.log(N.mcreg(x,y).slope,N.mcreg(x,y,{methodCi:"jackknife"}).slope)
