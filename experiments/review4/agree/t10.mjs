import * as N from '../lib/new.mjs'; import * as O from '../lib/old.mjs'; import {R,Z,A,pick,T,near,shuffle,cov,mean} from './lib.mjs';
let bad={};const B=(k,o)=>{(bad[k]??=[]).push(o)};let c={};
const ph=N.pnorm,q=N.qnorm;
// fit A,B of a curve independently; analytic pAUC numeric derivative; V eq 4
const fitAB=r=>{const xs=[],ys=[];r.sensitivities.forEach((se,i)=>{const sp=r.specificities[i];if(se>0&&se<1&&sp>0&&sp<1){xs.push(q(1-sp));ys.push(q(se))}});return [xs,ys]};
const area=(a,b,lo,hi)=>{const n=4000;let s=0;for(let i=0;i<n;i++){const t=lo+(hi-lo)*(i+.5)/n;s+=ph(a+b*q(t))}return s*(hi-lo)/n};
for(let k=0;k<60;k++){const n=40+Math.floor(R()*60),m=30+Math.floor(R()*60);const s=pick([1,.4,2.5]);const cc=A(n,()=>Z()),cs=A(m,()=>1+s*Z());const dir=R()<.5?1:-1;
 const r=N.roc({controls:cc.map(v=>v*dir),cases:cs.map(v=>v*dir)});const [xs,ys]=fitAB(r);
 // lm(qnorm(sp) ~ qnorm(se))
 const u=ys,v=xs.map(t=>-t);const sl=cov(u,v)/cov(u,u),ic=mean(v)-sl*mean(u);const a=ic/-sl,b=-1/sl;
 const spec=R()<.5?null:pick([[1,.8],[.9,.6],[.5,0]]);const [lo,hi]=spec?[1-spec[0],1-spec[1]]:[0,1];const h=1e-4;const F=(area(a+h,b,lo,hi)-area(a-h,b,lo,hi))/2/h,G=(area(a,b+h,lo,hi)-area(a,b-h,lo,hi))/2/h;const K=n/m;
 const V=(F*F*(1+b*b/K+a*a/2)+G*G*b*b*(1+K)/2/K)/m;const w=N.varRoc(r,{method:'obuchowski',...(spec?{partialAuc:spec}:{})}).value;if(!near(V,w,1e-3))B('obuV',[V,w,a,b,spec]);
 // smooth pAUC
 const S=N.smoothRoc(r,{method:pick(['binormal','density','fitdistr'])});const full=N.auc(S).auc;const pa=pick([[1,.8],[.9,.55]]);for(const focus of ['specificity','sensitivity']){const p=T(()=>N.auc(S,{partialAuc:pa,focus}));
  let pts=S.specificities.map((sp,i)=>focus=='specificity'?[sp,S.sensitivities[i]]:[S.sensitivities[i],sp]).sort((x,y)=>x[0]-y[0]||y[1]-x[1]);let nI=20000,sum=0;const at=t=>{let lo=0,hi=pts.length-1;while(hi-lo>1){const g=(lo+hi)>>1;pts[g][0]<=t?lo=g:hi=g}const [x0,y0]=pts[lo],[x1,y1]=pts[hi];return x1===x0?y0:y0+(y1-y0)*(t-x0)/(x1-x0)};for(let i=0;i<nI;i++)sum+=at(pa[1]+(pa[0]-pa[1])*(i+.5)/nI);sum*=(pa[0]-pa[1])/nI;
  if(p.err||Math.abs(p.auc-sum)>1e-4)B('smooth pauc',[p.err??p.auc,sum,S.method,focus,pa,full]);
  const co=T(()=>N.auc(S,{partialAuc:pa,focus,correct:true}));const mn=(pa[0]-pa[1])*(2-pa[0]-pa[1])/2,mx=pa[0]-pa[1];const ex=(1+(sum-mn)/(mx-mn))/2;if(co.err?sum>mn+1e-4:Math.abs(co.auc-ex)>2e-3)B('smooth corr',[co,ex])}
}
// powerRocTest kappa through duplicated controls
for(let k=0;k<60;k++){const n=60,m=40;const x=[...A(n,()=>Z()),...A(m,()=>1.2+Z())],y=[...A(n,()=>Z()),...A(m,()=>.5+1.5*Z())];for(let i=0;i<x.length;i++)y[i]+=.6*x[i];const g=[...A(n,()=>0),...A(m,()=>1)];
 for(const paired of [true,false]){const mk=(x,y,g)=>paired?[N.roc(g,x),N.roc(g,y)]:[N.roc({controls:x.filter((_,i)=>!g[i]),cases:x.filter((_,i)=>g[i])}),N.roc({controls:y.filter((_,i)=>!g[i]),cases:y.filter((_,i)=>g[i])})];
 const [r1,r2]=mk(x,y,g);const p=T(()=>N.powerRocTest(r1,r2,{power:.8,kappa:4.5})),p2=T(()=>N.powerRocTest(...mk([...x.slice(0,n),...x.slice(0,n),...x],[...y.slice(0,n),...y.slice(0,n),...y],[...g.slice(0,n),...g.slice(0,n),...g]),{power:.8}));
 if(p.err||p2.err||!near(p.ncases,p2.ncases,.03)||!near(p.ncontrols,p2.ncontrols,.03))B('kappa',[paired,p.err??p.ncases,p2.err??p2.ncases,p.ncontrols,p2.ncontrols]);
 const c1=T(()=>N.powerRocTest(r1,r2,{power:.8,kappa:1.5})),c2=T(()=>N.powerRocTest(r1,r2,{power:.8,kappa:1.5000001}));if(!c1.err&&!near(c1.ncases,c2.ncases,1e-6))B('kcont',[paired,c1.ncases,c2.ncases]);
 const lev=T(()=>N.powerRocTest(r1,r2,{power:.6,sigLevel:null}));if(!lev.err){const bk=N.powerRocTest(r1,r2,{sigLevel:lev.sigLevel}).power;if(Math.abs(bk-.6)>1e-6)B('levback',[lev.sigLevel,bk])}else B('lev '+lev.err,[]);}
 // one curve
 const r=N.roc(g,x);for(const o of [{ncases:30},{ncontrols:30},{ncases:30,ncontrols:50},{power:.9},{power:.9,sigLevel:null},{ncases:20,power:.5,sigLevel:null},{kappa:3,power:.9},{kappa:3,ncases:20}]){const a=T(()=>N.powerRocTest(r,o)),b=T(()=>N.powerRocTest({auc:r.auc,kappa:1.5,...o,...(o.power&&o.sigLevel===undefined||o.ncases||o.ncontrols?{}:{ncases:m,ncontrols:n})}));if(a.err||b.err){if(a.err!==b.err)B('one err',[o,a.err,b.err])}else for(const f of ['ncases','ncontrols','power','sigLevel','auc'])if(!near(a[f],b[f],1e-9))B('one',[o,f,a[f],b[f]])}
}
for(const k in bad)console.log(k,bad[k].length,JSON.stringify(bad[k].slice(0,4)).slice(0,900));
