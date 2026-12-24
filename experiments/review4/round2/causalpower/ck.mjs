import * as N from '../lib/new.mjs';import * as M from '../lib/mid.mjs';import * as O from '../lib/old.mjs';
console.warn=()=>{};
let s=5;const U=()=>{s=(s*1103515245+12345)%2147483648;return s/2147483648};const R=k=>Math.floor(U()*k);
const wss=(v,w)=>{const W=w.reduce((a,b)=>a+b,0);if(!W)return 0;const r=v[0];const m=v.reduce((a,x,i)=>a+w[i]*(x-r),0)/W;return v.reduce((a,x,i)=>a+w[i]*((x-r)-m)**2,0)};
function best(x,w,k){const id=x.map((_,i)=>i).sort((a,b)=>x[a]-x[b]);const v=id.map(i=>x[i]),q=id.map(i=>w[i]);const n=v.length;let D=Array(n+1).fill(Infinity);D[0]=0;for(let m=0;m<k;m++){const E=Array(n+1).fill(Infinity);for(let i=m+1;i<=n;i++)for(let j=m;j<i;j++){const c=D[j]+wss(v.slice(j,i),q.slice(j,i));if(c<E[i])E[i]=c}D=E}return D[n]}
const cost=(x,w,cl)=>{let t=0;for(const c of new Set(cl)){const id=x.map((_,i)=>i).filter(i=>cl[i]==c);t+=wss(id.map(i=>x[i]),id.map(i=>w[i]))}return t};
const kinds=[()=>R(20),()=>U()*100,()=>[-1e8,0,1e8,5e5][R(4)]+R(10),()=>U()<.1?-1e9:U()*100,()=>45000+U(),()=>Math.exp(U()*30),()=>1e-8*U(),()=>2000+R(12)*0.1,()=>1e15+R(50),()=>1e12*(U()<.3)+U()];
let bad={};const note=(k,m)=>{(bad[k]??=[]).push(m)};let tot=0;
const uniq=[];
for(let r=0;r<2500;r++){const kd=R(kinds.length),n=3+R(14);const x=Array.from({length:n},kinds[kd]);const wt=R(4);const w=x.map(()=>wt==0?1:wt==1?R(3):wt==2?U()*[1e-6,1,1e6][R(3)]:(U()<.4?0:2.5));if(!w.some(v=>v>0))continue;const pos=x.filter((_,i)=>w[i]>0),d=new Set(pos).size;
 const o=wt==0?{}:{y:w};
 const k=1+R(Math.min(5,d));tot++;
 let f;try{f=N.ckmeans(x,k,o)}catch(e){note('err '+kd+e.message,JSON.stringify({x,k,w}));continue}
 const b=best(x,w,k),c=cost(x,w,f.cluster);const scale=1e-9*b+1e-14*Math.max(...w)*Math.max(...x.map(Math.abs))**2*1e-2*0;
 const quant=(Math.max(...x.map(Math.abs))*2.3e-16)**2*n*Math.max(...w)*4;
 if(c>b*(1+1e-8)+quant){let ok=[];for(const [nm,L] of [['mid',M],['old',O]]){try{ok.push(nm+':'+cost(x,w,L.ckmeans(x,k,o).cluster))}catch(e){ok.push(nm+' E')}}note('subopt kind'+kd+' wt'+wt,`c=${c} best=${b} ${ok} ${JSON.stringify({x,k,w})}`)}
 if(new Set(f.cluster).size!==k)note('nclust',JSON.stringify({x,k,w,cl:f.cluster}));
 if(Math.abs(f.totWithinss-c)>1e-6*c+quant)note('tot'+kd,`${f.totWithinss} ${c} ${JSON.stringify({x,k,w})}`);
 // range: weights 0 removed
 const kr=[1,2+R(6)];const g=N.ckmeans(x,kr,o),h=N.ckmeans(pos,kr,wt==0?{}:{y:w.filter(v=>v>0)});const gc=g.cluster.filter((_,i)=>w[i]>0);
 if(gc.join()!==h.cluster.join())note('range0 kind'+kd+' wt'+wt,JSON.stringify({x,kr,w,g:g.cluster,h:h.cluster,bg:g.bic??g.BIC,bh:h.bic??h.BIC}));
 // affine
 const a=N.ckmeans(x.map(v=>v*1024),kr,o);if(a.cluster.join()!==g.cluster.join())note('scale kind'+kd,JSON.stringify({x,kr,w}));
 const perm=x.map((_,i)=>i).sort(()=>U()-.5);const p=N.ckmeans(perm.map(i=>x[i]),kr,wt==0?{}:{y:perm.map(i=>w[i])});if(p.cluster.join()!==perm.map(i=>g.cluster[i]).join())note('perm kind'+kd+' wt'+wt,JSON.stringify({x,kr,w,perm,g:g.cluster,p:p.cluster}));
 // classIntervals fisher & jenks
 if(wt==0&&d>k&&k>1){for(const style of ['fisher','jenks']){try{const ci=N.classIntervals(x,k,{style});const br=ci.brks??ci.breaks;const cl=x.map(v=>{let q=0;for(let i=1;i<br.length-1;i++)if(style=='fisher'?v>=br[i]:v>br[i])q=i;return q});const c2=cost(x,w,cl);if(c2>b*(1+1e-7)+quant)note('ci '+style+kd,`c=${c2} b=${b} ${JSON.stringify({x,k,br})} old ${JSON.stringify((O.classIntervals(x,k,{style}).brks))}`)}catch(e){note('cierr '+style+kd+e.message,JSON.stringify({x,k}))}}}
}
console.log(tot);for(const [k,v] of Object.entries(bad))console.log(k,v.length,v.sort((a,b)=>a.length-b.length)[0].slice(0,700));
