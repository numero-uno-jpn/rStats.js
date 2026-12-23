import * as N from '../lib/new.mjs'; import * as O from '../lib/old.mjs'; import {R,Z,A,pick,T,near,mean,shuffle,cov,sd} from './lib.mjs';
let bad={};const B=(k,o)=>{(bad[k]??=[]).push(o)};let c={},t0=Date.now();
const fl=(o,p='')=>{const r=[];const w=(v,k)=>{if(typeof v==='number')r.push([k,v]);else if(v&&typeof v==='object'&&!/dataUsage|warnings/.test(k))for(const q in v)w(v[q],k+'.'+q)};w(o,p);return r};
const eq=(k,a,b,info,m=1)=>{c[k]=(c[k]??0)+1;if(!!a.err!==!!b.err)return B(k,['err',a.err,b.err,info]);if(a.err)return;const x=fl(a),y=fl(b);if(x.length!==y.length)return B(k,['len',info]);x.forEach(([n,v],i)=>{if(!near(v,y[i][1],1e-7)&&Math.abs(v-y[i][1])>1e-9)B(k,[n,v,y[i][1],info])})};
while(Date.now()-t0<20000){const S=3+Math.floor(R()*6);const x=[],y=[],s=[];for(let i=0;i<S;i++){const m=1+Math.floor(R()*4),t=3*Z(),b=pick([0,.5])*Z();for(let j=0;j<m;j++){x.push(+(10+t+b+Z()).toFixed(1));y.push(+(10+t+Z()).toFixed(1));s.push(i+1)}}
 const o={trueValue:pick(['varying','constant']),method:pick(['anova','zou']),mode:pick([1,2])};
 const X=x.map(v=>R()<.1?pick([null,NaN,'']):v),Y=y.map(v=>R()<.1?pick([null,NaN,'']):v),L=s.map(v=>R()<.1?pick([null,NaN,undefined]):v);
 const na=v=>v===null||v===''||v===undefined||Number.isNaN(v);
 const keep=A(x.length,i=>i).filter(i=>!na(L[i])&&(o.trueValue==='constant'?!(na(X[i])&&na(Y[i])):!na(X[i])&&!na(Y[i])));
 const a=T(()=>N.blandAltmanRepeated(X,Y,L,o)),b=T(()=>N.blandAltmanRepeated(keep.map(i=>X[i]),keep.map(i=>Y[i]),keep.map(i=>L[i]),o));eq('rep miss '+o.trueValue,a,b,[X,Y,L,o]);
 const p=shuffle(keep);eq('rep order',b,T(()=>N.blandAltmanRepeated(p.map(i=>X[i]),p.map(i=>Y[i]),p.map(i=>'s'+L[i]),o)),[X,Y,L,o]);
 const old=T(()=>O.blandAltmanRepeated(x,y,s,o));eq('rep old',T(()=>N.blandAltmanRepeated(x,y,s,o)),old,[x,y,s,o]);
 // ySubject
 if(o.trueValue==='constant')eq('ysub',b,T(()=>N.blandAltmanRepeated(keep.map(i=>X[i]),p.map(i=>Y[i]),keep.map(i=>L[i]),{...o,ySubject:p.map(i=>L[i])})),[X,Y,L,o]);
 eq('reg',T(()=>N.blandAltmanRegression(X,Y)),T(()=>N.blandAltmanRegression(...[X,Y].map(v=>v.filter((_,i)=>!na(X[i])&&!na(Y[i]))))),[X,Y]);
 const f=N.blandAltmanRegression,r1=T(()=>f(x,y)),r2=T(()=>f(x.map(v=>v+45000),y.map(v=>v+45000)));if(!r1.err&&!r2.err){const q=r=>fl(r).filter(v=>/slope$/.test(v[0]));const u=q(r1),w=q(r2);u.forEach((v,i)=>{if(Math.abs(v[1]-w[i][1])>1e-6)B('reg shift',[v,w[i],x,y])})}
 // dataUsage
 if(!a.err&&a.dataUsage.nUsed!==keep.length)B('usage '+o.trueValue,[a.dataUsage.nUsed,keep.length,X,Y,L]);
}
// powerCT pilot: brute check pE,pC vs independent, missing; round trip
for(let k=0;k<1500;k++){const n=6+Math.floor(R()*20);const time=A(n,()=>Math.ceil(10*R())),status=A(n,()=>R()<.7?1:0),group=A(n,i=>i%2?'E':'C');const RR=pick([.5,.7,1.5,2.5]);
 const tm=time.map(v=>R()<.1?pick([null,'',NaN]):v),st=status.map(v=>R()<.05?null:v);const kp=A(n,i=>i).filter(i=>!(tm[i]===null||tm[i]===''||Number.isNaN(tm[i])||st[i]===null));
 const g=(t,s,gr)=>T(()=>N.powerCT({time:t,status:s,group:gr},50,50,RR));const a=g(tm,st,group),b=g(kp.map(i=>tm[i]),kp.map(i=>st[i]),kp.map(i=>group[i]));eq('ct miss',a,b,[tm,st,RR]);
 if(!b.err&&(b.pE>1||b.pC>1||b.power<0||b.power>1))B('ct range',[b.pE,b.pC,b.power]);
 const z=T(()=>N.ssizeCT({time,status,group},.8,1.5,RR));if(!z.err&&Number.isFinite(z.nE)){const w=T(()=>N.powerCT({time,status,group},z.nE,z.nC,RR));if(w.err||w.power<.8-1e-3||w.power>.95)B('ct back',[w.err??w.power,z.nE,z.nC,RR])}}
// paired 2x2 : mirror & brute strict
for(let k=0;k<150;k++){const pb=+(R()*.5).toFixed(2),pc=+(R()*.5).toFixed(2),or=pick([1,2,.5,3,1/3]),n=20+Math.floor(R()*30);for(const alternative of ['two.sided','one.sided'])for(const strict of [false,true]){const a=N.powerPaired2x2(pb,pc,n,{alternative,strict,nullOddsRatio:or}).power,b=N.powerPaired2x2(pc,pb,n,{alternative,strict,nullOddsRatio:1/or}).power;if(Math.abs(a-b)>1e-6&&Math.abs(pb-pc*or)>1e-9)B('p2 mirror',[pb,pc,or,n,alternative,strict,a,b]);
 }const u=N.powerPaired2x2(pb,pc,n,{nullOddsRatio:or}).power,v=N.powerPaired2x2(pb,pc,n,{nullOddsRatio:or,strict:true}).power;if(u>v+1e-9||v-u>.05)B('p2 strict',[pb,pc,or,n,u,v])}
// stratify
const g6=A(6,()=>.17),g7=A(7,()=>.14),g8=A(8,()=>.13);for(const g of [g6,g7,g8,[.33,.33,.33],[1/3,1/3,1/3]])for(const L of [N,O])console.log(g.length,T(()=>L.powerStratify(200,1.25,g,g.map(()=>.5),.6,g.map(()=>.4))));
for(let k=0;k<200;k++){const g=[.3,.7],P=[R(),R()],l=[R(),R()],hr=pick([.5,1.8]),T1=1+R();const n=T(()=>N.ssizeStratify(.8,T1,g,P,hr,l));if(n.err)continue;const p=N.powerStratify(n,T1,g,P,hr,l);if(Math.abs(p-.8)>.02&&n>30)B('strat',[n,p])}
console.log(c);for(const k in bad)console.log(k,bad[k].length,JSON.stringify(bad[k].slice(0,2)).slice(0,700));
