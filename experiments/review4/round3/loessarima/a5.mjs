import {load,rng,norm} from "./common.mjs";import {setup,deltaOf} from "./dense.mjs";
const M={};for(const f of ["old","mid","new"])M[f]=await load(f);
const grid=[];for(let a=-.98;a<.97;a+=.05)grid.push(a);grid.push(.97,.98,.985,.99,.995,.998,.999,.9995,.9999);
for(const [d,D,s] of [[0,0,1],[1,0,1],[2,0,1],[0,1,4],[1,1,4]])for(const gap of [0,1])for(const lev of [0,3000]){const u=rng(99),z=norm(u);const c={old:0,mid:0,new:0},one={old:0,mid:0,new:0},ex={};let T=0;
for(let r=0;r<60;r++){const nd=d+D*s,n=nd+27,del=deltaOf(d,D,s);const w=[];let y=[];const ph=[.8,.95,1][r%3];for(let t=0;t<n;t++){w.push((w[t-1]??0)*ph+z());let v=w[t];if(t>=nd)for(let k=0;k<nd;k++)v+=del[k]*y[t-k-1];y.push(v)}y=y.map(v=>v+lev);if(gap)for(let i=0;i<4;i++)y[i]=NaN;
const X=nd?[]:[y.map(()=>1)];const S=setup(y,{p:1,d,q:0,D,s,X});T++;
// profile over intercept for d=0 through GLS golden: use library coef's intercept only when nd>0 skip
const ev=(a,m)=>S.eval([a],[],[],[],nd?[]:[m]).ll;const obs=y.filter(v=>!Number.isNaN(v));
const prof=a=>{if(nd)return ev(a);const g=[obs[0]*1+a*obs.at(-1)+(1-a)*obs.slice(1,-1).reduce((p,q)=>p+q,0)][0]/(1+a+(1-a)*(obs.length-2));return ev(a,g)};
const best=Math.max(...grid.map(prof));
for(const f in M){let g;try{g=M[f].arima(y,{order:[1,d,0],seasonal:{order:[0,D,0],period:s},method:"ML"})}catch(e){c[f]+=1000;continue}const l=ev(g.coef[0],g.coef[1]);if(!(l>best-.05)){c[f]++;(ex[f]??=[]).length<2&&ex[f].push([r,g.coef.map(v=>+v.toFixed(5)),+g.loglik.toFixed(3),l,best])}if(g.coef[0]>.99995)one[f]++}}
console.log(`d=${d} D=${D} gap=${gap} lev=${lev} of ${T} below best>0.05:`,JSON.stringify(c),"ar~1:",JSON.stringify(one),JSON.stringify(ex.new??""))}
