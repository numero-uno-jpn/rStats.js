import {N,O,M,rng,nor,direct,dot,kinds} from "./u.mjs";
const r=rng(21),T=Date.now(),ks=Object.keys(kinds);let c=0;const L=[N,M,O];
const st={},ex={};const add=(t,i,e,info)=>{const q=st[t]??={cnt:0,N:0,M:0,O:0,mN:0,mM:0,mO:0};const nm='NMO'[i];if(i===0)q.cnt++;if(!(e<1e-6)){q[nm]++;if(i===0&&(!ex[t]||ex[t].n>info.n))ex[t]={...info,e}}q['m'+nm]=Math.max(q['m'+nm],Number.isNaN(e)?Infinity:e)};
const dmax=(a,b)=>Math.max(...a.map((v,i)=>Number.isNaN(v)&&Number.isNaN(b[i])?0:Math.abs(v-b[i])));
while(Date.now()-T<50000){const k=ks[c++%ks.length];const n=[4,5,6,8,12,20,30,60][Math.floor(r()*8)];const x=Array.from({length:n},()=>+kinds[k](r).toFixed(3));if(new Set(x).size<2)continue;
 const degree=Math.floor(r()*3),span=[.1,.3,.5,.75,.75,1,1.4,2][Math.floor(r()*8)];if(Math.floor(n*span)<1)continue;const family=r()<.3?'symmetric':'gaussian',surface=r()<.25?'direct':'interpolate';
 const cell=r()<.2?[.05,.5,1][Math.floor(r()*3)]:.2;const weights=r()<.3?x.map(()=>r()<.1?0:Math.ceil(r()*4)):undefined;if(weights&&!weights.some(v=>v>0))continue;
 const lo=Math.min(...x),hi=Math.max(...x),R=hi-lo;const y=x.map(v=>10+5*Math.sin(3*(v-lo)/R)+nor(r));const g=Array.from({length:13},(_,i)=>lo+R*i/12);const op={degree,span,family,surface,cell,...(weights?{weights}:{})};
 const info={k,n,op:JSON.stringify(op),x:n<=12?x.join():'',y:n<=12?y.map(v=>+v.toFixed(3)).join():''};
 L.forEach((l,i)=>{try{
  const f=l.loess(x,y,op),p=l.predictLoess(f,g).fit;const cmp=(t,xx,yy,o2,back,gg)=>{const f2=l.loess(xx,yy,o2),p2=l.predictLoess(f2,gg).fit;add(t+' fit',i,dmax(back(f2.fitted),f.fitted),info);add(t+' pred',i,dmax(p2.map(back.b??(v=>v)),p),info);add(t+' enp',i,Math.abs(f2.enp-f.enp)/f.enp,info)};
  const id=v=>v;
  const ord=x.map((_,j)=>j).sort((a,b)=>((a*7919)%101)-((b*7919)%101)||a-b);const bo=v=>{const o=[];ord.forEach((j,q)=>o[j]=v[q]);return o};bo.b=id;
  cmp('order',ord.map(j=>x[j]),ord.map(j=>y[j]),weights?{...op,weights:ord.map(j=>weights[j])}:op,bo,g);
  const ii=v=>v;ii.b=id;cmp('unit1e-6',x.map(v=>v*1e-6),y,op,ii,g.map(v=>v*1e-6));cmp('unit1e6',x.map(v=>v*1e6),y,op,ii,g.map(v=>v*1e6));cmp('shift45000',x.map(v=>v+45000),y,op,ii,g.map(v=>v+45000));cmp('mirror',x.map(v=>-v),y,op,ii,g.map(v=>-v));
  const by=v=>v.map(q=>(q-1000)/3);by.b=v=>(v-1000)/3;cmp('y affine',x,y.map(v=>1000+3*v),op,by,g);
  const pw=(t,ff)=>{const yy=x.map(ff);const f3=l.loess(x,yy,op);add(t+' fit',i,dmax(f3.fitted,yy)/(1+Math.max(...yy.map(Math.abs))),info);const gy=g.map(ff);add(t+' pred',i,dmax(l.predictLoess(f3,g).fit.map((v,q)=>Number.isNaN(v)?gy[q]:v),gy)/(1+Math.max(...yy.map(Math.abs))),info)};
  if(!weights){pw('const',()=>100);if(degree>=1)pw('line',v=>2+3*(v-lo)/R);if(degree>=2&&new Set(x).size>2)pw('parab',v=>2+3*((v-lo)/R)**2)}
  add('fit=predict',i,dmax(l.predictLoess(f,x).fit,f.fitted),info);
  if(!weights&&surface==='direct')add('direct=mine',i,dmax(f.fitted,family==='gaussian'?x.map(v=>dot(direct(x,x.map(()=>1),v,span,degree).row,y)):f.fitted),info);
 }catch(e){add('ERR '+e.message.slice(0,40),i,Infinity,info)}})}
for(const k in st)for(const j in st[k])st[k][j]=+st[k][j].toPrecision(2);console.table(st);for(const k in ex)console.log(k,JSON.stringify(ex[k]));
