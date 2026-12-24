const L={};for(const k of ["old","mid","new"]){L[k]=await import("../lib/"+k+".mjs");L[k].setWarningHandler?.(()=>{})}
let s=9;const u=()=>(s=(s*48271)%2147483647)/2147483647,z=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(6.283185307*u());
const n=60,d={X:[],M:[],pre:[],C:[],Y:[],G:[],w:[],h:[],T:[]};
for(let i=0;i<n;i++){const X=z(),pre=50+5*z(),C=z(),G=u()<.5?"a":"b",T=u()<.5?0:1;const M=pre*.7+2*X+3*T+3*z()+10;d.X.push(X);d.pre.push(pre);d.C.push(C);d.G.push(G);d.T.push(T);d.M.push(M);d.w.push(70+10*z()+3*X);d.h.push(1.7+.1*z());d.Y.push(.5*M-.3*pre+X+C+T+z()+(G=="a"?1:0))}
d.H=d.G.map(()=>u()<.5?0:1);d.b01=d.M.map(v=>v>50?1:0);d.L=d.G.map(()=>["p","q","r"][Math.floor(3*u())]);
const show=(treat,med,covM,covY,off="")=>{const fm=`${med} ~ ${[treat,...covM].join(" + ")}`,fy=`Y ~ ${[treat,med,...covY].join(" + ")}`+off,ft=`Y ~ ${[treat,...covM].join(" + ")}`;console.log("\n"+fm+"   |   "+fy);
for(const k in L){const N=L[k];let o=k+": ";try{const m=N.lm(fm,d),y=N.lm(fy,d);const names=Object.fromEntries((y.coefNames??y.names).map((v,i)=>[v,+y.coefficients[i].toFixed(4)]));if(k==="new")console.log(" coefs",JSON.stringify(names),"total",N.lm(ft,d).coefficients[1].toFixed(4));
 try{const r=N.sobelTest(m,y,{treat,mediator:med});o+=`a ${r.a.toFixed(4)} b ${r.b.toFixed(4)} ab ${(r.a*r.b).toFixed(4)}`}catch(e){o+="sobel: "+e.message.slice(0,170)}
 try{N.setSeed(1);const r=N.mediationMonteCarlo(m,y,{treat,mediator:med,nmc:2000});o+=" | MC "+JSON.stringify(r,(kk,v)=>Array.isArray(v)&&v.length>5?undefined:typeof v==="number"?+v.toFixed(4):v).slice(0,330)}catch(e){o+=" | MC "+e.message.slice(0,120)}}catch(e){o+=e.message.slice(0,200)}console.log(o)}};
d.W=d.X.map(()=>z());d.B=d.X.map(()=>u()<.5?0:1);d.D=d.M.map((v,i)=>d.pre[i]-v);d.S=d.M.map((v,i)=>d.pre[i]+v);d.lM=d.M.map(v=>v>50);
const f4=v=>typeof v==="number"?+v.toFixed(4):v;
const mm=(fm,fy,treat,mediator,moderator="W",data=d)=>{for(const k in L){const N=L[k];let o;try{N.setSeed(1);const r=N.moderatedMediation(N.lm(fm,data),N.lm(fy,data),data,{treat,mediator,moderator,method:"monteCarlo",nmc:4000});o=JSON.stringify(r,(q,v)=>["dataUsage","warnings","ci","method"].includes(q)||Array.isArray(v)&&v.length>4?undefined:f4(v)).slice(0,260)}catch(e){o=e.message.slice(0,200)}console.log(k.padEnd(4),fy.padEnd(44),mediator.padEnd(11),o)}};
d.W=d.X.map(()=>1+4*u());d.Y=d.Y.map((v,i)=>v+.1*d.W[i]*d.M[i]);d.XW=d.X.map((v,i)=>v*d.W[i]);
const short=(o)=>console.log(o);
mm("M ~ X + W + X:W + log(W)","Y ~ X + M*W + log(W)","X","M");
mm("M ~ X + W + I(X*W) + log(W)","Y ~ X + M*W + log(W)","X","M");
mm("M ~ X + W + I(X*W) + I(W^2)","Y ~ X + M*W + I(W^2)","X","M");
mm("M ~ X + W + I(X*W) + I(1/W)","Y ~ X + M*W","X","M");
const ss=(f,pred,o={},data=d,opt={})=>{for(const k in L){const N=L[k];let t;try{const r=N.simSlopes(N.lm(f,data,opt),data,{pred,modx:"W",...o});t="est "+r.estimate.map(v=>v.toFixed(4)).join(" ")+" se "+r.se.map(v=>v.toFixed(4)).join(" ")+" JN "+JSON.stringify(r.johnsonNeyman?.bounds??r.jn?.bounds??Object.keys(r).join()).slice(0,120)}catch(e){t=e.message.slice(0,190)}console.log(k.padEnd(4),f.padEnd(44),pred.padEnd(12),t)}};
ss("Y ~ M*W + pre + log(W)","M");
ss("Y ~ I(M - pre) + pre + M*W + log(W)","M");
ss("Y ~ I(M - pre) + pre + M*W","M");
ss("Y ~ I(M - pre)*W + M + log(W)","I(M - pre)");
ss("Y ~ I(M - pre)*W + pre*W + M*W","M");
ss("Y ~ I(M - pre)*W + pre*W + M*W + I(1/W)","M");
ss("Y ~ pre*W + M*W + I(1/W)","M");
const nn=d.X.map((_,i)=>i%9==0?NaN:d.M[i]),dn={...d,M:nn},db={...d,M:d.M.map((v,i)=>i%9==0?"":v)};
ss("Y ~ I(M - pre) + pre + M*W","M",{},dn);ss("Y ~ I(M - pre) + pre + M*W","M",{},dn,{weights:d.h});ss("Y ~ M*W+pre","M",{},dn,{weights:d.h});
ss("Y ~ I(M - pre) + pre + M*W","M",{robust:"HC3"},dn);ss("Y ~ M*W+pre","M",{robust:"HC3"},dn);
