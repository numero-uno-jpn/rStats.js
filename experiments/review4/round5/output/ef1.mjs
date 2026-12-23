const L={};for(const k of ["old","mid","new"]){L[k]=await import("../lib/"+k+".mjs");L[k].setWarningHandler?.(()=>{})}
let s=9;const u=()=>(s=(s*48271)%2147483647)/2147483647,z=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(6.283185307*u());
const n=60,d={X:[],M:[],pre:[],C:[],Y:[],G:[],w:[],h:[],T:[]};
for(let i=0;i<n;i++){const X=z(),pre=50+5*z(),C=z(),G=u()<.5?"a":"b",T=u()<.5?0:1;const M=pre*.7+2*X+3*T+3*z()+10;d.X.push(X);d.pre.push(pre);d.C.push(C);d.G.push(G);d.T.push(T);d.M.push(M);d.w.push(70+10*z()+3*X);d.h.push(1.7+.1*z());d.Y.push(.5*M-.3*pre+X+C+T+z()+(G=="a"?1:0))}
const show=(treat,med,covM,covY,off="")=>{const fm=`${med} ~ ${[treat,...covM].join(" + ")}`,fy=`Y ~ ${[treat,med,...covY].join(" + ")}`+off,ft=`Y ~ ${[treat,...covM].join(" + ")}`;console.log("\n"+fm+"   |   "+fy);
for(const k in L){const N=L[k];let o=k+": ";try{const m=N.lm(fm,d),y=N.lm(fy,d);const names=Object.fromEntries((y.coefNames??y.names).map((v,i)=>[v,+y.coefficients[i].toFixed(4)]));if(k==="new")console.log(" coefs",JSON.stringify(names),"total",N.lm(ft,d).coefficients[1].toFixed(4));
 try{const r=N.sobelTest(m,y,{treat,mediator:med});o+=`a ${r.a.toFixed(4)} b ${r.b.toFixed(4)} ab ${(r.a*r.b).toFixed(4)}`}catch(e){o+="sobel: "+e.message.slice(0,170)}
 try{N.setSeed(1);const r=N.mediationMonteCarlo(m,y,{treat,mediator:med,nmc:2000});o+=" | MC "+JSON.stringify(r,(kk,v)=>Array.isArray(v)&&v.length>5?undefined:typeof v==="number"?+v.toFixed(4):v).slice(0,330)}catch(e){o+=" | MC "+e.message.slice(0,120)}}catch(e){o+=e.message.slice(0,200)}console.log(o)}};
show("X","I(pre - M)",["pre"],["pre"]);
show("X","I(M - pre)",["pre"],["pre"]);
show("pre","I(M - pre)",["C"],["C"]);
show("X","M",["C"],["C"]," + offset(0.5 * M)");
show("X","I(pre - M)",["C"],["C"]);
show("X","I(-M)",["C"],["C"]);
show("X","I(w / h^2)",["h"],["h"]);
show("X","I(h / w)",["h"],["h"]);
show("X","I(h / w)",["w"],["w"]);
show("X","I(w / h^2)",["w","h"],["w","h"]);
