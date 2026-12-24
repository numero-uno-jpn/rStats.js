import * as N from '../lib/new.mjs'; import * as O from '../lib/old.mjs'; import {R,Z,A,pick,mean,sd,cov,T,near} from './lib.mjs';
// paired coverage
for(const ci of ['nct','goulet','t'])for(const bc of [true,false]){let out=[];
 for(const [s1,s2,rho,n,d] of [[1,1,.9,30,1],[1,2,.5,20,1],[2,1,-.5,15,2],[1,1,.95,10,.5],[1,3,.3,40,.2]])for(const g of ['glass1','glass2']){let c0=0,ex=0,K=300;const sg=g=='glass1'?s1:s2,m=d*sg;
 for(let k=0;k<K;k++){const x=[],y=[];for(let i=0;i<n;i++){const u=Z(),v=rho*u+Math.sqrt(1-rho*rho)*Z();x.push(m+s1*u);y.push(s2*v)}
 const c=N.tTOST(x,y,{eqb:1,glass:g,paired:true,smdCi:ci,biasCorrection:bc}).smd;if(c.confInt[0]<=d&&d<=c.confInt[1])c0++;if(!(c.confInt[0]<=c.estimate&&c.estimate<=c.confInt[1]))ex++}
 out.push((c0/K).toFixed(2)+(ex?'!'+ex:''))}console.log('paired',ci,bc,out.join(' '))}
// identities
let bad={};const B=(k,o)=>{(bad[k]??=[]).push(o)};
for(let k=0;k<1500;k++){const n1=2+Math.floor(R()*12),paired=R()<.5,n2=paired?n1:2+Math.floor(R()*12);const dig=pick([0,1,3]);const rd=v=>Number(v.toFixed(dig));
 const s1=pick([1,3,.5]),s2=pick([1,3,.5]);const x=A(n1,()=>rd(pick([0,2])+s1*Z())),y=A(n2,()=>rd(s2*Z()));
 const o={eqb:1,paired,glass:pick([undefined,'glass1','glass2']),smdCi:pick(['nct','goulet','t','z']),biasCorrection:R()<.5,varEqual:R()<.5,rmCorrection:R()<.5,mu:pick([0,0,.5])};
 const r=T(()=>N.tTOST(x,y,o)); const u=pick([1e-6,1e6,10,.1]);const o2={...o,eqb:u,mu:o.mu*u};
 const r2=T(()=>N.tTOST(x.map(v=>v*u),y.map(v=>v*u),o2));
 if(!!r.err!==!!r2.err){B('unit err',[x,y,o,u,r.err,r2.err]);continue} if(r.err)continue;
 const q=c=>[c.smd.estimate,c.smd.se,...c.smd.confInt];
 q(r).forEach((v,i)=>{if(!near(v,q(r2)[i],1e-6)&&Math.abs(v-q(r2)[i])>1e-9)B('unit '+i,[x,y,o,u,q(r),q(r2)])});
 if(o.mu===0){const r3=T(()=>N.tTOST(y,x,{...o,glass:o.glass&&(o.glass=='glass1'?'glass2':'glass1')}));if(r3.err)B('swap err',[r3.err]);else {const [e,s,l,h]=q(r3);[-e,s,-h,-l].forEach((v,i)=>{if(!near(v,q(r)[i],1e-6)&&Math.abs(v-q(r)[i])>1e-9)B('swap',[x,y,o,q(r),q(r3)])})}}
 if(sd(x)>0&&sd(y)>0){const rr=paired?cov(x,y)/sd(x)/sd(y):undefined;const r4=T(()=>N.tsumTOST({m1:mean(x),sd1:sd(x),n1,m2:mean(y),sd2:sd(y),n2,...(paired?{r12:rr}:{})},o));if(r4.err)B('sum err',[r4.err,x,y]);else q(r).forEach((v,i)=>{if(!near(v,q(r4)[i],1e-5)&&Math.abs(v-q(r4)[i])>1e-6)B('sum',[x,y,o,q(r),q(r4)])})}
 const [e,s,l,h]=q(r);if(!(l<=e&&e<=h))B('contain '+o.glass+o.smdCi+paired+o.biasCorrection,[x,y,o,q(r)]);if(Number.isNaN(s))B('nanse',[n1,n2,o]);
}
for(const k in bad)console.log(k,bad[k].length,JSON.stringify(bad[k][0]).slice(0,500));
