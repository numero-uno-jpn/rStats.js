import * as N from '../lib/new.mjs';import * as M from '../lib/mid.mjs';import * as O from '../lib/old.mjs';
console.warn=()=>{};
let s=11;const U=()=>{s=(s*1103515245+12345)%2147483648;return s/2147483648};const G=()=>Math.sqrt(-2*Math.log(U()+1e-12))*Math.cos(6.283185*U());
const n=120;const X=[],M_=[],Y=[],C=[],D=[],T=[],g=[],h=[],B=[],TB=[],W=[];
for(let i=0;i<n;i++){X.push(G()+3);T.push(i%2);TB.push(i%2==1);C.push(G()+5);D.push(G()+4);g.push('abc'[i%3]);h.push('pq'[Math.floor(i/3)%2]);W.push(1+i%4);M_.push(8+.5*X[i]+.3*T[i]+.3*C[i]+G());B.push(U()<.3+.2*T[i]?1:0);Y.push(1+.4*M_[i]+.2*X[i]+.3*C[i]+.5*B[i]+G())}
const df={X,M:M_,Y,C,D,T,TB,g,h,B,W,Trt:T.map(t=>t?'treated':'control'),BB:B.map(Boolean),lM:M_.map(Math.log)};
const run=(L,fm,fy,treat,mediator,fn='sobelTest',o)=>{try{const a=L.lm(fm,df),b=L.lm(fy,df);const r=L[fn](a,b,{treat,mediator,...o});return `ab ${(r.ab??r.estimate??NaN).toPrecision?.(7)} p ${(r.pValue??r.p??NaN)?.toPrecision?.(4)}`}catch(e){return 'E:'+e.message.slice(0,170)}};
const cases=[
// covariate interactions that must pass
['M~X+C','Y~X+M+C','X','M'],['M~X+C*D','Y~X+M+C*D','X','M'],['M~X+C*g','Y~X+M+C*g','X','M'],['M~X+g*h','Y~X+M+g*h','X','M'],['M~X+log(C)','Y~X+M+log(C):D+log(C)+D','X','M'],['M~X+I(C*D)','Y~X+M+I(C*D)+I(C-D)','X','M'],['M~X+poly(C,2)','Y~X+M+poly(C,2)*g','X','M'],
['M~X+I(C^2)+C','Y~X+M+C+I(C^2)','X','M'],
['log(M)~X+C*D','Y~X+log(M)+C*D','X','log(M)'],['scale(M)~X+C*D','Y~X+scale(M)+C*D','X','scale(M)'],['I(M-C)~X+C','Y~X+I(M-C)+C','X','I(M - C)'],['I(M-C)~X+C','Y~X+I(M-C)+C+C:D+D','X','I(M - C)'],['I(M-C)~X','Y~X+I(M-C)','X','I(M - C)'],['I(M/C)~X+D','Y~X+I(M/C)+D+C','X','I(M/C)'],
['M~Trt+C','Y~Trt+M+C','Trttreated','M'],['M~Trt+C*D','Y~Trt+M+C*D','Trttreated','M'],['M~factor(T)+C*D','Y~factor(T)+M+C*D','factor(T)1','M'],['M~TB+C','Y~TB+M+C','TBTRUE','M'],['M~g+C','Y~g+M+C','gb','M'],['M~log(X)+C*D','Y~log(X)+M+C*D','log(X)','M'],['M~scale(X)','Y~scale(X)+M','scale(X)','M'],
['M~I(X-C)+C','Y~I(X-C)+M+C','I(X - C)','M'],['M~I(X-C)+C+C:D','Y~I(X-C)+M+C+C:D','I(X - C)','M'],
['B~X+C','Y~X+factor(B)+C','X','factor(B)1'],['BB~X+C','Y~X+BB+C','X','BBTRUE'],['BB~X+C','Y~X+factor(BB)+C','X','factor(BB)TRUE'],
['M~X+offset(C)','Y~X+M+offset(C)','X','M'],
['M~X','Y~X+M+I(M^2)','X','M'],['M~X+I(X^2)','Y~X+M+I(X^2)','X','M'],['M~X','Y~X+M+I(X^2)','X','M'],['M~X','Y~X+M+I(X*C)','X','M'],['M~X','Y~X+M+X:C','X','M'],['M~X','Y~M+C','X','M'],
['M~X+C','Y~M+C+X:C','X','M'],['M~X+C','Y~M+C+C:D','X','M'],['log(M)~X','Y~X+log(M)+I(log(M)^2)','X','log(M)'],['lM~X','Y~X+lM','X','lM'],['M~X+M:0','Y~X+M','X','M'],
['M~X+ns(C,3)','Y~X+M+ns(C,3)','X','M'],
// must fail
['M~X','Y~X*M','X','M'],['M~X','Y~X+M+I(X*M)','X','M'],['M~X','Y~X+M+X:log(M)','X','M'],['M~X','Y~X+M+scale(X):scale(M)','X','M'],['M~X','Y~X+M+poly(M,2):X','X','M'],['M~X','Y~X+M+log(X*M)','X','M'],['M~X','Y~X+M+I(M*2):X','X','M'],['M~X','Y~X+M+I(M/X)','X','M'],['log(M)~X','Y~X*log(M)','X','log(M)'],['log(M)~X','Y~X+log(M)+X:M','X','log(M)'],['M~Trt','Y~Trt*M','Trttreated','M'],['M~X*C','Y~X+M+C','X','M'],['M~X+C','Y~X+M*C','X','M'],['M~X+C','Y~X+M+C+log(M):C','X','M'],['M~X+C+log(X):C','Y~X+M+C','X','M'],['M~scale(X)*C','Y~scale(X)+M+C','scale(X)','M'],['I(M-C)~X+C','Y~X+I(M-C)*D','X','I(M - C)'],['I(M-C)~X+C','Y~X+I(M-C)+C+M:D','X','I(M - C)'],['I(M-C)~X+C','Y~X*I(M-C)+C','X','I(M - C)'],['M~factor(T)','Y~factor(T)+M+T:M','factor(T)1','M'],['M~T','Y~factor(T)*M','T','M'],['M~Trt','Y~(Trt=="treated")*M','Trttreated','M'],['M~I(X-C)+C','Y~I(X-C)+M+C+I(X-C):M','I(X - C)','M'],['M~I(X-C)+C','Y~I(X-C)+M+C+X:M','I(X - C)','M'],['M~X+C','Y~M+C+X:M','X','M'],['M~I(X-C)','Y~I(X-C)*M','I(X - C)','M'],['M~X','Y~X+M+pmax(X,M)','X','M'],['M~X','Y~X+M+ifelse(X>3,M,0)','X','M'],['M~X+C','Y~X+M+C+I(M-C)','X','M'],
];
for(const c of cases){if(c[0]=='M~X'&&c[1]=='Y~X*M'&&!cases.f){cases.f=1;console.log('----- must fail')}const a=run(N,...c),m=run(M,...c),o=run(O,...c);console.log(c.join(' | '),'\n   N',a,m===a?'':'\n   M '+m,o===a?'':'\n   O '+o)}
