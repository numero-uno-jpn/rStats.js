import * as N from '../lib/new.mjs';import * as M from '../lib/mid.mjs';import * as O from '../lib/old.mjs';
const V=[['new',N],['mid',M],['old',O]];const T=f=>{try{return f()}catch(e){return 'ERROR '+e.message.slice(0,140)}};const go=(t,f)=>{console.log('\n#',t);for(const [n,L] of V)console.log(' ',n,T(()=>f(L)))};
// C1
const n=40,i=[...Array(n).keys()],trt=i.map(k=>k%2),h=i.map(k=>1.5+(k*7%10)/25),w0=i.map(k=>60+(k*13%17)),w=w0.map((v,k)=>v-3*trt[k]+(k*11%7)/3),Y=i.map(k=>.5*w[k]/h[k]**2+trt[k]+(k*5%9)/4);
const g=i.map(k=>'ab'[k%4>>1]);const d={trt,h,w0,w,Y,g,b1:w.map((v,k)=>v/h[k]**2),b0:w0.map((v,k)=>v/h[k]**2)};
go('C1 BMI as I(w/h^2), baseline BMI as covariate',L=>L.sobelTest(L.lm('I(w/h^2) ~ trt + I(w0/h^2)',d),L.lm('Y ~ trt + I(w/h^2) + I(w0/h^2)',d),{treat:'trt',mediator:'I(w/h^2)'}).ab);
go('C1 the same with the two ratios as columns',L=>L.sobelTest(L.lm('b1 ~ trt + b0',d),L.lm('Y ~ trt + b1 + b0',d),{treat:'trt',mediator:'b1'}).ab);
go('C1b change score, covariate log(w0)*g',L=>L.sobelTest(L.lm('I(w - w0) ~ trt + log(w0) * g',d),L.lm('Y ~ trt + I(w - w0) + log(w0) * g',d),{treat:'trt',mediator:'I(w - w0)'}).ab);
{const d2={...d,ch:w.map((v,k)=>v-w0[k])};go('C1b columns',L=>L.sobelTest(L.lm('ch ~ trt + log(w0) * g',d2),L.lm('Y ~ trt + ch + log(w0) * g',d2),{treat:'trt',mediator:'ch'}).ab)}
// C2
for(const q of [{n:1e6,p1:1e-5,power:.5},{n:1e7,p1:1e-4,power:.8},{n:1e6,p1:1e-4,power:.2},{n:1e5,p1:1e-3,power:.2},{n:1e6,p1:1e-3,power:.5}])go('C2 powerPropTest p2 '+JSON.stringify(q),L=>{const r=L.powerPropTest({...q,p2:null});return r.p2+' power '+L.powerPropTest({n:q.n,p1:q.p1,p2:r.p2}).power+' '+r.warnings});
const bis=(n,p1,pw)=>{let a=p1,b=.5;for(let k=0;k<200;k++){const m=(a+b)/2;N.powerPropTest({n,p1,p2:m}).power<pw?a=m:b=m}return a};console.log('  in [p1,1]:',bis(1e6,1e-5,.5),bis(1e7,1e-4,.8),bis(1e6,1e-4,.2),bis(1e5,1e-3,.2),bis(1e6,1e-3,.5));
go('C2 p1, p2 = 1e-4, n 1e5, power .2 one-sided',L=>{const r=L.powerPropTest({n:1e5,p2:1e-4,p1:null,power:.2,alternative:'one.sided'});return r.p1+' '+r.warnings});
{let a=0,b=1e-4;for(let k=0;k<200;k++){const m=(a+b)/2;N.powerPropTest({n:1e5,p1:m,p2:1e-4,alternative:'one.sided'}).power>.2?a=m:b=m}console.log('  in [0,p2]',a)}
// C5
const x=[1,2,3,4,5,6,7,8],z=[3,1,4,1,5,9,2,6],y=[2,1,4,3,7,5,8,9];
go('C5 simSlopes I(x - z)',L=>L.simSlopes(L.lm('y ~ I(x - z) * z',{x,y,z}),{x,y,z},{pred:'I(x - z)',modx:'z',modxValues:[1,4]}).estimate);
{const e={x,y,z,u:x.map((v,k)=>v-z[k])};go('C5 column',L=>L.simSlopes(L.lm('y ~ u * z',e),e,{pred:'u',modx:'z',modxValues:[1,4]}).estimate)}
const B=[[1,2,3],[3,1,2],[1,3,2],[2,1,3],[1,3,2]];go('C6 mapValues(frdAllPairsConoverTest)',L=>JSON.stringify(L.frdAllPairsConoverTest(B,'a',{a:B}).pValue??Object.keys(L.frdAllPairsConoverTest(B,'a',{a:B}))));go('C6 map index',L=>Object.keys(L.frdAllPairsConoverTest(B,0,[B])).join());
go('C7 fromRows ["",NaN]',L=>L.fromRows([{a:''},{a:NaN}]));go('rank naLast false',L=>L.rank([3,NaN,1],{naLast:false}));go('sameAsLevel B',L=>{const B=trt.map((t,k)=>(k*7%5<2+t)?1:0);const e={...d,B};return [['factor(B)1','Y~trt+factor(B)'],['B','Y~trt+B']].map(([m,f])=>L.sobelTest(L.lm('B~trt',e),L.lm(f,e),{treat:'trt',mediator:m}).ab)});
// C3 / C4
{const x=[1,0.5,0.4,1.1,1,0.2,0.4],y=[3,3,2,1,0,0,1];go('C3 ckmeans range, weights 0',L=>{const r=L.ckmeans(x,[1,6],{y});return r.cluster.join()+' bic '+r.bic.map(b=>b.bic.toFixed(2))});go('C3 rows of weight 0 removed',L=>{const r=L.ckmeans([1,.5,.4,1.1,.4],[1,6],{y:[3,3,2,1,1]});return r.cluster.join()+' bic '+r.bic.map(b=>b.bic.toFixed(2))});
const P=[[1,2,3],[2,1,5],[3,3,1],[1,5,2]],q=a=>Math.sqrt(a.reduce((s,v)=>s+v*v,0)),D=P.map(a=>P.map(b=>1-a.reduce((s,v,k)=>s+v*b[k],0)/q(a)/q(b)));
go('C4 sammon matrix',L=>L.sammon(D).stress);go('C4 sammon table',L=>L.sammon({values:D,rows:null,cols:null}).stress);go('C4 isoMDS table',L=>L.isoMDS({values:D,rows:null,cols:null}).stress);
go('C8 ties and weight 0, order 1/2',L=>[L.ckmeans([1,2,9,9,10],2,{y:[1,1,0,1,1]}).cluster.join(),L.ckmeans([1,2,9,9,10],2,{y:[1,1,1,0,1]}).cluster.join()]);
go('C9 pf(1-4.4e-13,1e36,1e25) (normal 0.16260)',L=>L.pf(1-4.4e-13,1e36,1e25));go('C9 pf(1+1e-15,1e40,1e30) (normal .78379)',L=>L.pf(1+1e-15,1e40,1e30));go('C10 qf(.5,1e30,1e25) and its pf',L=>[L.qf(.5,1e30,1e25),L.pf(L.qf(.5,1e30,1e25),1e30,1e25)]);go('C11 pnorm(1,5,[1,2])',L=>L.pnorm(1,5,[1,2]))}
