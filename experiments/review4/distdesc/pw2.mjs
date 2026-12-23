import * as N from '../lib/new.mjs';
const t=(x,o)=>{try{const p=N.powerTransform(x,o);return [p.lambda,p.se,p.logLik,p.n,p.warnings.length]}catch(e){return e.message}};
console.log(t([1,2,null,3,NaN,5]),t([1,2,3,5]),t(['',1,2,3,5]),t([1,2,3,5,1,2,3,5]),t([1,1,1,2]),t([1,2]),t([0,1,2]),t([1e-300,1,1e300]),t([1,1+1e-15,1+3e-15]),t(Float32Array.from([1,2,3,5])),t(new Int32Array([1,2,3,5])),t([-1,-2,-3,-5],{family:'yjPower'}),t([0,0,0,1,2],{family:'yjPower'}),t([1e10,1e10+1,1e10+5]),t([[1,2],[3,4]]),t(Array.from({length:1e5},(_,i)=>1+i)),t([true,1,2]),t(undefined));
console.log(N.yjPower([-2,-1e-12,0,1e-12,1,NaN,null,Infinity,-Infinity,""],0.5),N.yjPower([1,2,-3],0),N.yjPower([1,2,-3],2),N.yjPower([1,2,-3],1));
