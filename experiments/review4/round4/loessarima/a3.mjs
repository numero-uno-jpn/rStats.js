import {M,rng,st} from "./h.mjs";import * as A from "./a.mjs";import {fcast} from "./fc.mjs";
// forecasts with fixed coefs near a unit root
const res=[];for(const [d,D,S] of [[1,0,1],[2,0,1],[1,1,4],[2,1,4],[1,1,12],[1,2,4],[2,1,12],[2,2,4],[1,2,12],[2,2,12]])for(const ar of [[.9],[.97],[.99],[1.5,-.52],[1.9,-.905]]){let D1=0,D2=0,h1=0;for(let s=1;s<=2;s++){const r=rng(s*17);const a=A.dpoly(d,D,S),n=a.length-1+40;const w=[];for(let t=0;t<n+300;t++)w.push(r.z()+ar.reduce((z,b,i)=>z+(t>i?b*w[t-i-1]:0),0));const y=[];for(let t=0;t<n;t++)y.push(t<a.length-1?100+r.z():w[t+300]-a.slice(1).reduce((z,b,k)=>z+b*y[t-k-1],0));
 const ord=[ar.length,0,0,0,S];const f=M.new.arima(y,{order:[ar.length,d,0],seasonal:{order:[0,D,0],period:S},fixed:ar,method:"ML",transformPars:false});const P=M.new.predictArima(f,12);const pp=P.pred??P.fit,ref=fcast(y,ord,d,D,ar,12,f.sigma2);ref.forEach(([m,e],i)=>{const q=Math.abs(pp[i]-m)/e,z=Math.abs(P.se[i]/e-1);if(q>D1)D1=q;if(z>D2){D2=z;h1=i+1}})}
 if(D1>.003||D2>.003)res.push([d,D,S,ar,"max err in se",D1,"rel SE",D2,"h",h1])}
res.forEach(v=>console.log(st(v)));
// SE cases
{const mk=(s)=>{};}
