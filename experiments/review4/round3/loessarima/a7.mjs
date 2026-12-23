import {load,rng,norm} from "./common.mjs";import {setup,deltaOf} from "./dense.mjs";
const M={};for(const f of ["old","mid","new"])M[f]=await load(f);
const gen=(n,d,ph,R)=>{const u=rng(7),z=norm(u);let y;for(let r=0;r<=R;r++){const del=deltaOf(d,0,1),w=[];y=[];for(let t=0;t<n;t++){w.push((w[t-1]??0)*ph+z());let v=w[t];if(t>=d)for(let k=0;k<d;k++)v+=del[k]*y[t-k-1];y.push(+(v+(t?0:50)).toFixed(3))}}return y};
for(const [n,d,q,ph,R] of [[30,1,0,.9,5],[60,1,0,.97,5],[120,1,0,.97,3],[120,2,0,.97,3],[120,1,1,.97,0]]){const y=gen(n,d,ph,R);console.log("## n",n,"d",d,"q",q,n<=60?JSON.stringify(y):"");
for(const f in M)for(const k of ["ML","CSS-ML"])try{const g=M[f].arima(y,{order:[1,d,q],method:k});const pr=M[f].predictArima(g,3);console.log(f,k,g.coef,"nobs",g.nobs,"s2",g.sigma2,"ll",g.loglik,"aic",g.aic,"se",Math.sqrt(g.varCoef[0][0]),"pred",(pr.pred??pr.mean).map(v=>v.toFixed(2)).join(" "),JSON.stringify(g.warnings))}catch(e){console.log(f,k,e.message)}
if(q===0){const S=setup(y,{p:1,d,q:0});let b=[-1e9];for(let a=.5;a<.99999;a+=.001){const l=S.eval([a],[],[],[],[]).ll;if(l>b[0])b=[l,a]}console.log("dense max",b,"at .99999",S.eval([.99999],[],[],[],[]).ll)}}
