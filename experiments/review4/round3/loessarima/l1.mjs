import {load,rng,norm,refLoess} from "./common.mjs";
for(const f of ["old","mid","new"]){const m=await load(f);const u=rng(77),z=norm(u);
let good=0,bad=0,ex=[],inv=0,invEx=[],off=0,offEx=[],none=0,err={};const worst={};
for(let r=0;r<700;r++){const p=1+Math.floor(u()*4),n=8+Math.floor(u()*30);const kinds=Array.from({length:p},()=>Math.floor(u()*3));
const X=Array.from({length:n},()=>kinds.map(k=>k===0?u()*10:k===1?1+Math.floor(u()*3):[0.1,1,10,30][Math.floor(u()*4)]));
if(u()<.3)for(let i=0;i<4;i++)X[i]=X[i+4].slice();
const degree=Math.floor(u()*3);const o={span:[.2,.3,.5,.75,1,1.5][Math.floor(u()*6)],degree,surface:"direct"};
if(p>1&&u()<.25)o.parametric=[Math.floor(u()*p)];if(p>1&&degree===2&&u()<.25)o.dropSquare=[Math.floor(u()*p)];if(u()<.2)o.normalize=false;
const wp=X.map(()=>1);if(u()<.4){for(let i=0;i<n;i++)wp[i]=u()<.2?0:Math.round(u()*20)/4+.25;o.weights=wp}
const y=X.map(q=>50+q.reduce((a,v,j)=>a+(j+1)*.7*v,0)+z());let fit;try{fit=m.loess(X,y,o)}catch(e){err[e.message]=(err[e.message]??0)+1;continue}
const pts=[...X.slice(0,4),...Array.from({length:4},()=>X[0].map((_,j)=>{const a=X.map(q=>q[j]);const lo=Math.min(...a),hi=Math.max(...a);return lo+u()*(hi-lo)}))];
const pr=m.predictLoess(fit,pts,{se:true});
// transformed
const sh=X[0].map(()=>(u()-.5)*200),sc=X[0].map(()=>10**(u()*8-4));const perm=X.map((_,i)=>i).sort(()=>u()-.5);
const tr=q=>q.map((v,j)=>(v+sh[j])*sc[j]);const canScale=o.normalize!==false||p===1;const tr2=canScale?tr:q=>q.map((v,j)=>v+sh[j]);
const f2=m.loess(perm.map(i=>tr2(X[i])),perm.map(i=>(y[i]+1000)*1e3),{...o,...(o.weights?{weights:perm.map(i=>wp[i])}:{})});const pr2=m.predictLoess(f2,pts.map(tr2),{se:true});
pts.forEach((x0,i)=>{const v=pr.fit[i];const ref=refLoess(X,wp,x0,o);if(ref===null){none++;return}
const rv=ref.row.reduce((a,l,k)=>a+l*y[k],0);
if(ref.minr>1e-3){good++;if(!(Math.abs(v-rv)<1e-6*(1+Math.abs(rv)))){bad++;if(ex.length<3)ex.push([r,p,JSON.stringify(o).slice(0,80),v,rv,ref.minr])}}
const seR=fit.s*Math.sqrt(ref.row.reduce((a,l,k)=>l===0?a:a+l*l/wp[k],0));if(ref.minr>1e-3&&Math.abs(pr.se[i]-seR)>1e-6*(1+seR))bad++;
const b=pr2.fit[i]/1e3-1000;if(!(Math.abs(b-v)<1e-5*(1+Math.abs(v)))){inv++;if(invEx.length<4)invEx.push([r,i,p,JSON.stringify(o).slice(0,80),v,b,ref.minr])}
if(Math.abs(v-(50+x0.reduce((a,q,j)=>a+(j+1)*.7*q,0)))>200){off++;if(offEx.length<4)offEx.push([r,i,p,degree,v,ref.minr])}});
}
console.log(f,{good,bad,inv,off,none});console.log(JSON.stringify({err,ex,invEx,offEx}))}
