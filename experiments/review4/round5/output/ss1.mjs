const L={};for(const k of ["old","mid","new"]){L[k]=await import("../lib/"+k+".mjs");L[k].setWarningHandler?.(()=>{})}
let s=9;const u=()=>(s=(s*48271)%2147483647)/2147483647,z=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(6.283185307*u());
const n=60,d={X:[],M:[],pre:[],C:[],Y:[],G:[],w:[],h:[],T:[]};
for(let i=0;i<n;i++){const X=z(),pre=50+5*z(),C=z(),G=u()<.5?"a":"b",T=u()<.5?0:1;const M=pre*.7+2*X+3*T+3*z()+10;d.X.push(X);d.pre.push(pre);d.C.push(C);d.G.push(G);d.T.push(T);d.M.push(M);d.w.push(70+10*z()+3*X);d.h.push(1.7+.1*z());d.Y.push(.5*M-.3*pre+X+C+T+z()+(G=="a"?1:0))}
d.H=d.G.map(()=>u()<.5?0:1);d.b01=d.M.map(v=>v>50?1:0);d.L=d.G.map(()=>["p","q","r"][Math.floor(3*u())]);
const show=(treat,med,covM,covY,off="")=>{const fm=`${med} ~ ${[treat,...covM].join(" + ")}`,fy=`Y ~ ${[treat,med,...covY].join(" + ")}`+off,ft=`Y ~ ${[treat,...covM].join(" + ")}`;console.log("\n"+fm+"   |   "+fy);
for(const k in L){const N=L[k];let o=k+": ";try{const m=N.lm(fm,d),y=N.lm(fy,d);const names=Object.fromEntries((y.coefNames??y.names).map((v,i)=>[v,+y.coefficients[i].toFixed(4)]));if(k==="new")console.log(" coefs",JSON.stringify(names),"total",N.lm(ft,d).coefficients[1].toFixed(4));
 try{const r=N.sobelTest(m,y,{treat,mediator:med});o+=`a ${r.a.toFixed(4)} b ${r.b.toFixed(4)} ab ${(r.a*r.b).toFixed(4)}`}catch(e){o+="sobel: "+e.message.slice(0,170)}
 try{N.setSeed(1);const r=N.mediationMonteCarlo(m,y,{treat,mediator:med,nmc:2000});o+=" | MC "+JSON.stringify(r,(kk,v)=>Array.isArray(v)&&v.length>5?undefined:typeof v==="number"?+v.toFixed(4):v).slice(0,330)}catch(e){o+=" | MC "+e.message.slice(0,120)}}catch(e){o+=e.message.slice(0,200)}console.log(o)}};
d.W=d.X.map(()=>z());d.D=d.M.map((v,i)=>d.pre[i]-v);d.S=d.M.map((v,i)=>d.pre[i]+v);d.E=d.M.map((v,i)=>v-d.pre[i]);d.Y=d.Y.map((v,i)=>v+.2*d.W[i]*d.M[i]/5);
const sl=(f,pred)=>{for(const k in L){const N=L[k];let o;try{const r=N.simSlopes(N.lm(f,d),d,{pred,modx:"W"});o=(r.slopes??r.simpleSlopes??r).map?.(q=>[q.estimate??q.est??q.slope,q.stdError??q.se].map(v=>v?.toFixed(4)).join("/")).join("  ")??JSON.stringify(r).slice(0,400)}catch(e){o=e.message.slice(0,200)}console.log(k.padEnd(4),f.padEnd(40),pred.padEnd(12),o)}};
sl("Y ~ D * W + pre","D");sl("Y ~ I(pre - M) * W + pre","I(pre - M)");
sl("Y ~ S * W + pre","S");sl("Y ~ I(pre + M) * W + pre","I(pre + M)");sl("Y ~ I(M + pre) * W + pre","I(M + pre)");
sl("Y ~ E * W + pre","E");sl("Y ~ I(M - pre) * W + pre","I(M - pre)");sl("Y ~ I(M - pre) * W + M","I(M - pre)");
sl("Y ~ M * W + pre","M");sl("Y ~ M * W + pre + I(M - pre)","M");sl("Y ~ I(M - pre) + M * W + pre","M");sl("Y ~ scale(M) * W + pre","scale(M)");sl("Y ~ M*W + M:G","M");sl("Y ~ log(M)*W + M","log(M)");sl("Y ~ scale(M)*W + M:C","scale(M)");
