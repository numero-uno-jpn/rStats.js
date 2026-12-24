import * as N from '../lib/new.mjs';import * as O from '../lib/old.mjs';import{rng,norm,solve}from'./lib.mjs';
const near=(a,b,t=1e-4)=>a.length===b.length&&a.every((v,i)=>Math.abs(v-b[i])<=t*(1e-3+Math.abs(b[i])));
const T0=Date.now(),c={},sh={};const rec=(k,ok,info)=>{(c[k]??={ok:0,BAD:0})[ok?'ok':'BAD']++;if(!ok&&(sh[k]=(sh[k]??0)+1)<=2)console.log(k,info)};
const flat=f=>[...f.coefficients,...f.covariance.map((r,i)=>Math.sqrt(r[i])),...f.alpha,f.scale];
const E={epsilon:1e-10,maxit:200};
for(let s=1;s<1500&&Date.now()-T0<50000;s++){const r=rng(s*86028121);const G=20+Math.floor(r()*15),T=4;const id=[],wv=[],x=[],g=[],t=[],y=[],yb=[],yc=[];const corstr=['independence','exchangeable','ar1','unstructured'][s%4];const fam=['gaussian','poisson','binomial'][Math.floor(r()*3)];
for(let i=0;i<G;i++){const u=.7*norm(r),gg=['a','b','c'][i%3];for(let j=0;j<T;j++){if(r()<.2)continue;id.push(i);wv.push(j*10+5);const xx=norm(r);x.push(xx);g.push(gg);const tt=1+r();t.push(tt);const eta=.3+.4*xx+(gg==='b'?.3:0)+u*.7;y.push(fam==='gaussian'?eta*3+norm(r)+Math.log(tt):fam==='poisson'?N.qpois(r(),Math.exp(eta)*tt):(r()<1/(1+Math.exp(-eta))?1:0))}}
const n=y.length;const w=r()<.3?y.map(()=>1+Math.floor(r()*3)):null;const base={id:'id',waves:'wv',corstr,family:fam,...(w?{weights:'w'}:{}),...E};const d={id,wv,x,g,t,y,...(w?{w}:{})};
let A;try{A=N.geeglm('y~x+g+offset(log(t))',d,base)}catch(e){rec('err '+corstr+' '+fam+e.message.slice(0,60),false,s);continue}
if(!A.converged){rec('noconv '+corstr+fam,true);continue}
const fa=flat(A);
try{
// offset forms
const lt=t.map(Math.log);const B=N.geeglm('y~x+g',{...d,lt},{...base,offset:lt});rec('offset opt',near(flat(B),fa),s);
rec('offset split',near(flat(N.geeglm('y~x+g+offset(lt/2)+offset(0.5*log(t))',{...d,lt},base)),fa),[s,flat(N.geeglm('y~x+g+offset(lt/2)+offset(0.5*log(t))',{...d,lt},base)),fa]);
// permute rows within cluster
const p=y.map((_,i)=>i);for(let i=n-1;i>0;i--){if(id[p[i]]!==id[p[i-1]])continue;if(r()<.5)[p[i],p[i-1]]=[p[i-1],p[i]]}
const pd=Object.fromEntries(Object.entries(d).map(([k,v])=>[k,p.map(i=>v[i])]));
rec('perm within '+corstr,near(flat(N.geeglm('y~x+g+offset(log(t))',pd,base)),fa),[s,flat(N.geeglm('y~x+g+offset(log(t))',pd,base)),fa]);
// permute clusters
const key=Array.from({length:G},()=>r());const pc=y.map((_,i)=>i).sort((a,b)=>key[id[a]]-key[id[b]]||a-b);const cd=Object.fromEntries(Object.entries(d).map(([k,v])=>[k,pc.map(i=>v[i])]));rec('perm clusters '+corstr,near(flat(N.geeglm('y~x+g+offset(log(t))',cd,base)),fa),s);
// missing row
const dm={...d};for(const k in dm)dm[k]=[...d[k].slice(0,3),d[k][3],...d[k].slice(3)];dm.x=[...x.slice(0,3),['',null,NaN][s%3],...x.slice(3)];dm.wv[3]=95;try{rec('missing row',near(flat(N.geeglm('y~x+g+offset(log(t))',dm,base)),fa),s)}catch(e){rec('missing row',false,e.message)}
const dz={...dm,x:[...x.slice(0,3),9,...x.slice(3)],w:[...(w??y.map(()=>1)).slice(0,3),0,...(w??y.map(()=>1)).slice(3)]};rec('weight0 row',near(flat(N.geeglm('y~x+g+offset(log(t))',dz,{...base,weights:'w'})),fa),s);
// alpha by moments & score
const e=A.pearsonResiduals;const byid={};id.forEach((v,i)=>(byid[v]??=[]).push(i));
if(corstr==='unstructured'&&!w){const al=[];for(let a=0;a<T;a++)for(let b=a+1;b<T;b++){let S=0,m=0;for(const R of Object.values(byid)){const i=R.find(q=>wv[q]===a*10+5),j=R.find(q=>wv[q]===b*10+5);if(i!==undefined&&j!==undefined){S+=e[i]*e[j];m++}}al.push(S/m/A.scale)}rec('alpha moments',near(A.alpha,al,1e-3),[s,A.alpha,al])}
rec('scale',!w?Math.abs(A.scale-e.reduce((q,v)=>q+v*v,0)/n)<1e-4*A.scale:true,[A.scale]);
// sandwich gaussian/poisson/binomial direct
{const X=y.map((_,i)=>[1,x[i],+(g[i]==='b'),+(g[i]==='c')]);const mu=A.fittedValues;const v=mu.map(m=>fam==='gaussian'?1:fam==='poisson'?m:m*(1-m));const W=w??y.map(()=>1);const P=4;const Br=Array.from({length:P},()=>Array(P).fill(0)),Me=Br.map(q=>[...q]),sc=Array(P).fill(0);
const rk=[5,15,25,35];const pi=(a,b)=>{if(a>b)[a,b]=[b,a];return a*4-(a*(a+1))/2+(b-a-1)};
for(const R of Object.values(byid)){const m=R.length;const V=R.map((i,a)=>R.map((j,b)=>{const ra=rk.indexOf(wv[i]),rb=rk.indexOf(wv[j]);const rho=a===b?1:corstr==='independence'?0:corstr==='exchangeable'?A.alpha[0]:corstr==='ar1'?A.alpha[0]**Math.abs(ra-rb):A.alpha[pi(ra,rb)];return rho*Math.sqrt(v[i]*v[j]/W[i]/W[j])*A.scale}));
const res=R.map(i=>y[i]-mu[i]);const D=R.map(i=>X[i].map(q=>q*v[i]));const Vr=solve(V,res);const VD=X[0].map((_,k)=>solve(V,D.map(q=>q[k])));const u=X[0].map((_,k)=>D.reduce((q,dd,i)=>q+dd[k]*Vr[i],0));for(let a=0;a<P;a++){sc[a]+=u[a];for(let b=0;b<P;b++){Me[a][b]+=u[a]*u[b];Br[a][b]+=D.reduce((q,dd,i)=>q+dd[a]*VD[b][i],0)}}}
const st=solve(Br,sc);rec('score zero '+corstr,st.every((q,i)=>Math.abs(q)<1e-3*Math.sqrt(A.covariance[i][i])),[s,st]);
const inv=X[0].map((_,k)=>solve(Br,X[0].map((_,q)=>+(q===k))));const cov=inv.map((a,i)=>Math.sqrt(a.reduce((q,v1,m)=>q+v1*Me[m].reduce((q2,v2,l)=>q2+v2*inv[i][l],0),0)));rec('sandwich '+corstr+(w?' w':''),near(A.covariance.map((q,i)=>Math.sqrt(q[i])),cov,1e-3),[s,A.covariance.map((q,i)=>Math.sqrt(q[i])),cov])}
// anova vs block Wald
if(s%4===1||1){try{const an=N.geeAnova(A);const F0=N.geeglm('y~x+offset(log(t))',d,base);const C=F0.covariance;const zx=F0.coefficients[1]**2/C[1][1];rec('anova row1',Math.abs(an.values[0][1]-zx)<1e-3*(1+zx),[s,an.values,zx]);const cmp=N.geeAnova(A,F0);rec('anova two',Math.abs(cmp.values[0][1]-an.values[1][1])<1e-6*(1+an.values[1][1]),[s])}catch(e){rec('anova err '+e.message.slice(0,50),false,s)}}
const nd={x:x.slice(0,7),g:g.slice(0,7),t:t.slice(0,7)};rec('predict',near(N.geePredict(A,{newdata:nd,type:'response'}),A.fittedValues.slice(0,7),1e-9),s);
rec('unused level',near(flat(N.geeglm('y~x+g+offset(log(t))',d,{...base,levels:{g:['a','zz','b','c']}})),fa,1e-6),s);
}catch(e){rec('THROW '+e.message.slice(0,50),false,[s,fam,corstr,A.alpha])}}
console.log(c)
