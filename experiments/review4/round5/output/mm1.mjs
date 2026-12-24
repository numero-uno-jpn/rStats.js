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
mm("D ~ X*W + pre","Y ~ X + D*W + pre","X","D");
mm("I(pre - M) ~ X*W + pre","Y ~ X + I(pre - M)*W + pre","X","I(pre - M)");
mm("S ~ X*W + pre","Y ~ X + S*W + pre","X","S");
mm("I(pre + M) ~ X*W + pre","Y ~ X + I(pre + M)*W + pre","X","I(pre + M)");
mm("M ~ X*W + pre","Y ~ X + M*W + pre","X","M");
mm("M ~ X + W + I(X*W) + pre","Y ~ X + M+W + I(M*W) + pre","X","M");
mm("M ~ X*B + pre","Y ~ X + M*B + pre","X","M","B");
mm("M ~ X*B + pre","Y ~ X + M + factor(B) + M:factor(B) + pre","X","M","B");
mm("M ~ X*G + pre","Y ~ X + M*G + pre","X","M","G");
mm("M ~ X*G + pre","Y ~ X + G/M + pre","X","M","G");
mm("M ~ X*G + pre","Y ~ X*G + M:G + pre","X","M","G");
mm("lM ~ X*W + pre","Y ~ X + lM*W + pre","X","lM");
