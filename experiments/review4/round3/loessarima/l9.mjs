import {load,rng,norm,refLoess} from "./common.mjs";
for(const f of ["old","new"]){const m=await load(f);const u=rng(4321),z=norm(u);const bad={},ex={};let tot=0;
const chk=(k,a,b,info,tol=1e-5)=>{const t=(Number.isNaN(a)&&Number.isNaN(b))||a===b||Math.abs(a-b)<=tol*(1+Math.abs(a));if(!t){bad[k]=(bad[k]??0)+1;(ex[k]??=[]).length<2&&ex[k].push([a,b,...info])}};
for(let r=0;r<400;r++){const p=1+Math.floor(u()*4),n=10+Math.floor(u()*30);const kinds=Array.from({length:p},()=>Math.floor(u()*3));
const X=Array.from({length:n},()=>kinds.map(k=>k===0?u()*10:k===1?1+Math.floor(u()*3):[0.1,1,10,30][Math.floor(u()*4)]));
const degree=Math.floor(u()*3);const o={span:[.3,.5,.75,1,1.5][Math.floor(u()*5)],degree,family:u()<.7?"symmetric":"gaussian"};
if(p>1&&u()<.25)o.parametric=[Math.floor(u()*p)];if(degree===2&&u()<.25)o.dropSquare=[Math.floor(u()*p)];
const wp=X.map(()=>1);if(u()<.5){for(let i=0;i<n;i++)wp[i]=u()<.15?0:Math.round(u()*20)/4+.25;o.weights=wp}
const y=X.map(q=>50+q.reduce((a,v,j)=>a+(j+1)*.7*v,0)+z());if(u()<.4)y[3]+=60;
const sh=X[0].map(()=>(u()-.5)*200),sc=X[0].map(()=>2**Math.round(u()*20-10));const perm=X.map((_,i)=>i).sort(()=>u()-.5);const tr=q=>q.map((v,j)=>(v+sh[j])*sc[j]);
if(![29,78,102,164,262].includes(r)){u;}
let A,B;try{A=m.loess(X,y,o)}catch(e){continue}B=m.loess(perm.map(i=>tr(X[i])),perm.map(i=>(y[i]+1000)*1024),{...o,...(o.weights?{weights:perm.map(i=>wp[i])}:{})});tot++;
const info=[r,p,JSON.stringify({...o,weights:o.weights?1:0})];
perm.forEach((i,k)=>chk("fitted",A.fitted[i],B.fitted[k]/1024-1000,[...info,i],1e-4));chk("enp",A.enp,B.enp,info);chk("trace",A.traceHat,B.traceHat,info);if(!(Math.abs(A.oneDelta)<1e-6))chk("s",A.s,B.s/1024,info,1e-4);chk("d2",A.twoDelta,B.twoDelta,info);
const A2=m.loess(X,y,{...o,span:o.span*1.4}),B2=m.loess(perm.map(i=>tr(X[i])),perm.map(i=>(y[i]+1000)*1024),{...o,span:o.span*1.4,...(o.weights?{weights:perm.map(i=>wp[i])}:{})});
const a=m.anovaLoess(A,A2),b=m.anovaLoess(B,B2);if(Math.abs(A.oneDelta)>1e-3&&Math.abs(A2.oneDelta)>1e-3)chk("anovaF",a.fValue[1],b.fValue[1],info,1e-3);
if(o.weights&&A.fitted.some(Number.isNaN))bad.nan=(bad.nan??0)+1;
if([29,78,102,164,262].includes(r)){const R=X.map((q,i)=>refLoess(X,wp,q,o));console.log(r,info.join(" "),"n",n,"one",A.oneDelta,B.oneDelta,A2.oneDelta,B2.oneDelta,"F",a.fValue[1],b.fValue[1],"rss",a.rss,b.rss.map(v=>v/1024**2));if([78,164,262].includes(r))A.fitted.forEach((v,i)=>{const g=B.fitted[perm.indexOf(i)]/1024-1000;if(Math.abs(v-y[i])>100||Math.abs(v-g)>1e-4)console.log(i,"y",y[i],"fit",v,g,"wls",R[i]&&R[i].row.reduce((s,l,k)=>s+l*y[k],0),R[i]?.minr,R[i]?.m,"w",wp[i])})}}
console.log(f,tot,JSON.stringify(bad),JSON.stringify(ex).slice(0,1500))}
