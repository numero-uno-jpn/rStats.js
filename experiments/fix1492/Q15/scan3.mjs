// Models with several variance parameters on harsh data, by the library alone: the fit of each bundle against the best of
// many starts on standardised covariates. Forms: 1 (x | g), 2 (1 | g) + (1 | h), 3 (1 | g) + (0 + x | g), 4 (x + x2 | g)
import {rng,norm} from './crit.mjs';
const [form,a,b,...libs]=process.argv.slice(2);const Ls=[];for(const l of libs)Ls.push(await import(l));const R=Ls[Ls.length-1];
const F=[,v=>`y ~ ${v} + (${v} | g)`,v=>`y ~ ${v} + (1 | g) + (1 | h)`,v=>`y ~ ${v} + (1 | g) + (0 + ${v} | g)`,v=>`y ~ ${v} + x2 + (${v} + x2 | g)`][form];
const bad=Ls.map(()=>0),ms=Ls.map(()=>0),err=Ls.map(()=>0);let n=0;const L=[];
for(let s=+a;s<=+b;s++){const r=rng(s*104729+form*17);const k=4+Math.floor(r()*8),m=(form==4?4:3)+Math.floor(r()*3),s0=[0,.5,2][Math.floor(r()*3)],s1=[0,.5,1][Math.floor(r()*3)],d={y:[],x:[],x2:[],g:[],h:[]};const int=r()<.4;
 for(let i=0;i<k;i++){const A=s0*norm(r),B=s1*norm(r);for(let j=0;j<m;j++){if(r()<.15)continue;const x=int?1+Math.floor(r()*6):norm(r),x2=norm(r);d.x.push(x);d.x2.push(x2);d.g.push('g'+i);d.h.push('h'+Math.floor(r()*4));d.y.push(5+A+B*x+norm(r)*(r()<.1?4:1))}}
 if(r()<.7)d.x[Math.floor(r()*d.x.length)]+=[5,30,300][Math.floor(r()*3)]*(r()<.5?1:-1);
 const N=d.x.length,mx=d.x.reduce((q,v)=>q+v,0)/N,sx=Math.sqrt(d.x.reduce((q,v)=>q+(v-mx)**2,0)/N);d.z=form==3?d.x.map(v=>v/sx):d.x.map(v=>(v-mx)/sx);const reml=s%2===0,adj=reml?Math.log(sx):0;// the criteria differ by the unit
 const fits=Ls.map((l,i)=>{const t0=performance.now();try{return l.lmer(F('x'),d,{REML:reml})}catch(e){err[i]++;return e.message.slice(0,50)}finally{ms[i]+=performance.now()-t0}});
 if(fits.every(f=>typeof f==='string'))continue;n++;
 if(process.env.FAST){if(fits.length>1&&JSON.stringify(fits[0].theta)!==JSON.stringify(fits[1].theta)){L.push([s,fits[0].logLik,fits[1].logLik,fits[1].theta.map(v=>+v.toPrecision(3)).join(),"N="+N])}continue}
 let best=-Infinity,ba;const p=R.lmer.length&&(typeof fits.at(-1)==='string'?undefined:fits.at(-1).theta.length)||[0,3,2,2,6][form];const V=[.05,1,6,40];
 const starts=[];const q=form==4?[[0,3,5]]:form==1?[[0,2]]:[[0,1]];const diag=q[0];const idx=diag.map(()=>0);
 for(;;){const st=new Array(p).fill(0);diag.forEach((j,i)=>st[j]=V[idx[i]]);starts.push(st);if(form==1&&idx[0]>0&&idx[1]>0)for(const c of [.99,-.99]){const t=st.slice();t[1]=c*st[2];t[2]=st[2]*.14;starts.push(t)}let i=0;while(i<idx.length&&++idx[i]===V.length)idx[i++]=0;if(i===idx.length)break}
 for(const st of starts){try{const g=R.lmer(F('z'),d,{REML:reml,start:st});if(g.theta.some(v=>Math.abs(v)>150))continue;const v=g.logLik-adj;if(v>best){best=v;ba=g.theta}}catch{}}
 const row=fits.map((f,i)=>{if(typeof f==='string')return f;if(f.logLik<best-1e-4){bad[i]++;return f.logLik.toFixed(4)+'*'}return f.logLik.toFixed(4)});if(row.some(v=>v.endsWith('*')))L.push([s,...row,best.toFixed(4),ba.map(v=>+v.toPrecision(3)).join(),'N='+N])}
console.log('form',form,{n,bad:bad.join(),err:err.join(),ms:ms.map(Math.round).join()});for(const l of L.slice(0,+(process.env.L??10)))console.log(...l);
