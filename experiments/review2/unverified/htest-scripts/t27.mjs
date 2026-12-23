import {r} from './lib.mjs';
r.setSeed(1);const n=2000,x=Array.from(r.rnorm(n)),e=Array.from(r.rnorm(n));
for(const cum of [[.33,.66],[.7,.8,.9]]){const cut=cum.map(p=>r.qnorm(p));const y=x.map((v,i)=>1+cut.filter(c=>c<.6*v+.8*e[i]).length);
 const o=r.polyserial(x,y,{stdErr:true});const cnt=[];y.forEach(v=>cnt[v-1]=(cnt[v-1]||0)+1);
 const m=r.mean(y),sd=r.sd(y);console.log('counts',cnt,'std codes',cnt.map((_,i)=>((i+1-m)/sd).toFixed(2)),'cuts',o.cuts.map(c=>c.toFixed(2)),'rho',o.rho.toFixed(3),'chisq',o.chisq,'df',o.df,'p',r.pchisq(o.chisq,o.df,{lowerTail:false}))}
{const cut=[.7,.8,.9].map(p=>r.qnorm(p));const y=x.map((v,i)=>1+cut.filter(c=>c<.6*v+.8*e[i]).length);const o=r.polyserial(x,y,{stdErr:true});const mx=r.mean(x),sx=r.sd(x),q=[-9,r.qnorm(.25),0,r.qnorm(.75),9],rc=[-9,...o.cuts,9];
 const T=[0,1,2,3].map(_=>[0,0,0,0]);x.forEach((v,i)=>{const z=(v-mx)/sx;T[y[i]-1][q.slice(1,4).filter(b=>b<z).length]++});let g=0;const phi=t=>Math.exp(-t*t/2)/Math.sqrt(2*Math.PI);
 for(let a=0;a<4;a++)for(let b=0;b<4;b++){const h=(q[b+1]-q[b])/2000;let p=0;for(let k=0;k<2000;k++){const u=q[b]+(k+.5)*h,s=Math.sqrt(1-o.rho**2);p+=phi(u)*(r.pnorm((rc[a+1]-o.rho*u)/s)-r.pnorm((rc[a]-o.rho*u)/s))*h}if(T[a][b])g+=2*T[a][b]*Math.log(T[a][b]/n/p)}console.log('chisq by category',g,r.pchisq(g,11,{lowerTail:false}))}
