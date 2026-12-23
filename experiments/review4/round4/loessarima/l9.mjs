import {M,rng,exact,st} from "./h.mjs";
const c={};const N=M.new;const bump=(k,D,info)=>{const q=c[k]??={n:0,bad:0,ex:[]};q.n++;if(!(D<1e-5)){q.bad++;if(q.ex.length<4)q.ex.push([D,...info])}};
for(let s=1;s<=400;s++){const r=rng(s);const p=1+s%3;const n=15+Math.floor(r.u()*40);const kind=s%5;const X=Array.from({length:n},(_,i)=>Array.from({length:p},(_,j)=>kind==0?r.u()*10:kind==1?Math.round(r.u()*5):kind==2?r.z():kind==3?[.1,.2,.3,.5,1,3][Math.floor(r.u()*6)]:(i%2)*30+r.u()));
 const y=X.map(v=>20+v[0]+2*Math.sin(v[p-1])+.5*r.z());const o={span:[.2,.3,.5,.75,1][Math.floor(r.u()*5)],degree:Math.floor(r.u()*3),surface:r.u()<.5?"direct":"interpolate",family:r.u()<.3?"symmetric":"gaussian"};const w=X.map(()=>.2+r.u());
 const nd=Array.from({length:8},()=>{const a=X[Math.floor(r.u()*n)],b=X[Math.floor(r.u()*n)],t=r.u();return a.map((v,j)=>v*t+b[j]*(1-t))});
 const go=(X,y,nd,oo=o)=>{const q=N.loess(X,y,oo);const P=N.predictLoess(q,nd,{se:true});return {f:q.fitted,p:P.fit,se:P.se,st:[q.traceHat,q.enp,q.s]}};
 const cmp=(k,a,b,tr=v=>v,ix)=>{let D=0;for(const f of ["f","p"])a[f].forEach((v,i)=>{const bv=b[f][f=="f"&&ix?ix[i]:i];if(isNaN(v)&&isNaN(bv))return;D=Math.max(D,isNaN(v)!==isNaN(bv)?9:Math.abs(tr(v)-bv))});a.st.forEach((v,i)=>{if(i<2)D=Math.max(D,Math.abs(v-b.st[i]))});bump(k,D,[s,p,n,kind,o])};
 try{const a=go(X,y,nd,{...o,weights:w});
 cmp("y+45000",a,go(X,y.map(v=>v+45000),nd,{...o,weights:w}),v=>v+45000);cmp("y*1e6",a,(()=>{const z=go(X,y.map(v=>v*1e6),nd,{...o,weights:w});z.f=z.f.map(v=>v/1e6);z.p=z.p.map(v=>v/1e6);return z})());
 for(const u of [1e-6,1e6,.3937])cmp("x*"+u,a,go(X.map(v=>v.map(t=>t*u)),y,nd.map(v=>v.map(t=>t*u)),{...o,weights:w}));
 const m2=a=>a.map(v=>v.map(t=>t+2000));cmp("x+2000",a,go(m2(X),y,m2(nd),{...o,weights:w}));
 const ix=X.map((_,i)=>i).sort(()=>r.u()-.5);const inv=[];ix.forEach((v,k)=>inv[v]=k);cmp("perm",a,go(ix.map(i=>X[i]),ix.map(i=>y[i]),nd,{...o,weights:ix.map(i=>w[i])}),undefined,inv);
 const un=go(X,y,nd);cmp("w=3",un,go(X,y,nd,{...o,weights:X.map(()=>3)}));
 // outside range, vs old and exact
 if(o.surface=="direct"&&o.family=="gaussian"){const out=X.slice(0,6).map(v=>v.map(t=>t+(r.u()<.5?-1:1)*3));const pn=N.predictLoess(N.loess(X,y,{...o,normalize:false}),out).fit;out.forEach((v,i)=>{const e=exact(X,y,y.map(()=>1),v,o);if(!e.def&&!isNaN(e.v)&&e.g<100)bump("outside",Math.abs(pn[i]-e.v)/10,[s,p,n,kind,o,e.g,e.v,pn[i]])})}
 }catch(e){bump("ERR "+e.message.slice(0,60),9,[s])}}
for(const k in c){console.log(k,c[k].n,"bad",c[k].bad);c[k].ex.forEach(e=>console.log("   ",st(e)))}
for(const n of [300,1000,2000]){const r=rng(1);const x=Array.from({length:n},()=>r.u()*10),y=x.map(v=>Math.sin(v)+r.z()*.1);for(const f in M){const t=performance.now();M[f].loess(x,y,{statistics:n>1000?"none":"exact"});console.log(n,f,(performance.now()-t).toFixed(0))}}
