import * as N from '../lib/new.mjs';import * as M from '../lib/mid.mjs';import * as O from '../lib/old.mjs';
console.warn=()=>{};
let s=11;const U=()=>{s=(s*1103515245+12345)%2147483648;return s/2147483648};const G=()=>Math.sqrt(-2*Math.log(U()+1e-12))*Math.cos(6.283185*U());
const n=120;const X=[],M_=[],Y=[],C=[],D=[],T=[],g=[],h=[],B=[],TB=[],W=[];
for(let i=0;i<n;i++){X.push(G()+3);T.push(i%2);TB.push(i%2==1);C.push(G()+5);D.push(G()+4);g.push('abc'[i%3]);h.push('pq'[Math.floor(i/3)%2]);W.push(1+i%4);M_.push(8+.5*X[i]+.3*T[i]+.3*C[i]+G());B.push(U()<.3+.2*T[i]?1:0);Y.push(1+.4*M_[i]+.2*X[i]+.3*C[i]+.5*B[i]+G())}
const df={X,M:M_,Y,C,D,T,TB,g,h,B,W,Trt:T.map(t=>t?'treated':'control'),BB:B.map(Boolean),lM:M_.map(Math.log)};
const run=(L,fm,fy,treat,mediator,fn='sobelTest',o)=>{try{const a=L.lm(fm,df),b=L.lm(fy,df);const r=L[fn](a,b,{treat,mediator,...o});return `ab ${(r.ab??r.estimate??NaN).toPrecision?.(7)} p ${(r.pValue??r.p??NaN)?.toPrecision?.(4)}`}catch(e){return 'E:'+e.message.slice(0,170)}};
df.wt=df.M.map(m=>m*8+G());df.ht=df.C.map((c,i)=>1.6+.02*G());df.wt0=df.wt.map(w=>w-2+3*G());df.trt=df.T;
df.base=df.M.map(m=>m-1+G());df.tot=df.C.map(c=>c+20+G());df.Xn=df.X.map(x=>Math.abs(x)+1);
const show=(L,f,...a)=>{try{const r=L[f](...a);return f=='moderatedMediation'?`lo ${r.indirectLow.estimate.toPrecision(7)} hi ${r.indirectHigh.estimate.toPrecision(7)} dir ${r.directLow.estimate.toPrecision(7)} ${r.method}`:`ab ${(r.ab??r.estimate).toPrecision(7)}`}catch(e){return 'E:'+e.message.slice(0,210)}};
const CC=[
['I(wt/ht^2)~trt+I(wt0/ht^2)','Y~trt+I(wt/ht^2)+I(wt0/ht^2)','trt','I(wt/ht^2)'],
['I(wt/ht^2)~trt+I(wt0/ht^2)','Y~trt+I(wt/ht^2)','trt','I(wt/ht^2)'],
['I(M/tot)~I(Xn/tot)','Y~I(Xn/tot)+I(M/tot)','I(Xn/tot)','I(M/tot)'],
['log(M/tot)~log(Xn/tot)','Y~log(Xn/tot)+log(M/tot)','log(Xn/tot)','log(M/tot)'],
['I(M-base)~X+log(base)','Y~X+I(M-base)+log(base)','X','I(M - base)'],
['I(M-base)~X+I(C-base)','Y~X+I(M-base)+I(C-base)','X','I(M - base)'],
['I(M-base)~X','Y~X+I(M-base)+I(base^2)*D','X','I(M - base)'],
['M~I(Xn/tot)+I(C/tot)','Y~I(Xn/tot)+M+I(C/tot)','I(Xn/tot)','M'],
];
for(const [fm,fy,t,md] of CC){const L=N;const a=N.lm(fm,df),b=N.lm(fy,df);const nm=b.names??[];
 const names=(b.coefficientNames??b.names??Object.keys(b.coefficients));const find=x=>names.find?.(q=>q.replace(/ /g,'')==x.replace(/ /g,''))??x;
 for(const f of ['sobelTest','mediationMonteCarlo'])for(const [n,L] of [['N',N],['M',M],['O',O]])console.log(f,fm,'|',fy,n,show(L,f,L.lm(fm,df),L.lm(fy,df),{treat:find(t),mediator:find(md)}))}
console.log(N.lm(CC[0][1],df).names);
const MM=[['log(M)~X*W+C*D','Y~X*W+log(M)*W+C*D','X','log(M)'],['log(M)~X*W','Y~X*W+log(M)*W+X:M','X','log(M)'],['I(M-base)~X*W+I(C-base)','Y~X*W+I(M-base)*W+I(C-base)','X','I(M - base)'],['I(wt/ht^2)~trt*W+I(wt0/ht^2)','Y~trt*W+I(wt/ht^2)*W+I(wt0/ht^2)','trt','I(wt/ht^2)'],['M~TB*W+C','Y~TB*W+M*W+C:D','TB','M'],['M~X*W+C','Y~X*W+M*W+I(M^2)','X','M'],['I(M-C)~X*W+C','Y~X*W+I(M-C)*W+C','X','I(M - C)'],['I(M-C)~X*W+C','Y~X*W+I(M-C)*W+C*D','X','I(M - C)']];
for(const [fm,fy,t,md] of MM){const names=N.lm(fy,df).names??[];const find=x=>names.find?.(q=>q.replace(/ /g,'')==x.replace(/ /g,''))??x;for(const [n,L] of [['N',N],['M',M],['O',O]])console.log(fm,'|',fy,n,show(L,'moderatedMediation',L.lm(fm,df),L.lm(fy,df),df,{treat:t,mediator:find(md),moderator:'W',nmc:50,method:'monteCarlo'}))}
