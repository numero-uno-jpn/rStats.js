import {N,O,rng,tr,inv,rel} from './h.mjs';
const R=rng(4);let c={};const note=(k,s)=>{c[k]=(c[k]||0)+1;if(c[k]<=2)console.log(k,s)};
// poly year
for(let q=0;q<200;q++){const k=R.i(8,25);const yr=Array.from({length:k},()=>R.i(1990,2020));const v=yr.map(()=>Math.exp(R.n()*.6-3));const y=yr.map((t,i)=>.01*(t-2005)+Math.sqrt(v[i])*R.n()*1.3);
 for(const deg of [1,2,3]){const mk=(o)=>yr.map(t=>Array.from({length:deg},(_,d)=>(t-o)**(d+1)));const a=tr(()=>N.rma(y,v,{mods:mk(0)})),b=N.rma(y,v,{mods:mk(2005)});if(typeof a==='string'){note('deg'+deg+a,'');continue}if(a.beta.rows.length<=deg){note('deg'+deg+' dropped',JSON.stringify([yr,a.warnings]));continue}
  const pa=N.predictRma(a),pb=N.predictRma(b);const e=Math.max(...pa.se.map((s,i)=>rel(s,pb.se[i])),...pa.pred.map((s,i)=>Math.abs(s-pb.pred[i])/pb.se[i]));const eQ=Math.abs(a.QM-b.QM)/(1+b.QM);if(e>1e-3||eQ>1e-3||Math.abs(a.tau2-b.tau2)>1e-4)note(`deg${deg} off`,JSON.stringify([e,eQ,a.tau2,b.tau2,pa.se.slice(0,4),pb.se.slice(0,4)]))}}
// CR2
for(let q=0;q<60;q++){const S=R.i(6,10);const y=[],v=[],cl=[],x=[],z=[];for(let s=0;s<S;s++){const m=R.i(1,4),u=R.n()*.3;for(let j=0;j<m;j++){const vv=Math.exp(R.n()*.5-3);v.push(vv);y.push(.2+u+Math.sqrt(vv)*R.n());cl.push('c'+s);x.push(R.n());z.push(R.i(0,1))}}
 const mk=(o,u,i)=>[(x[i]+o)*u,z[i]];const o=[0,5,-3,2000][R.i(0,3)],u=[1,1e-3,1e4][R.i(0,2)];
 for(const both of [0,1]){const F=(o,u)=>N.rmaMv(y,v,{mods:y.map((_,i)=>both?mk(o,u,i):[mk(o,u,i)[0]]),random:'~1|cl',data:{cl}});const f=F(0,1),g=F(o,u);const r=N.robustRma(f,cl,{clubSandwich:true}),s=N.robustRma(g,cl,{clubSandwich:true});
 const nm=(o,u)=>[[(0+o)*u,1],[(1.3+o)*u,0]].map(r=>both?r:[r[0]]);const p1=N.predictRmaMv(f,{newmods:nm(0,1),robust:r}),p2=N.predictRmaMv(g,{newmods:nm(o,u),robust:s});
 const e=Math.max(...['pred','se','ci.lb','pi.ub'].flatMap(k=>p1[k].map((b,i)=>Math.abs(b-p2[k][i])/p1.se[i])));if(e>1e-4)note('CR2 pred inv',JSON.stringify([o,u,both,e,p1,p2]).slice(0,700));
 // prediction at x=0 (both mods 0) must equal intercept's interval; brute: reparam so prediction is intercept
 const h=N.rmaMv(y,v,{mods:y.map((_,i)=>both?[x[i]-1.3,z[i]]:[x[i]-1.3]),random:'~1|cl',data:{cl}});const t=N.robustRma(h,cl,{clubSandwich:true});const i=1;if(Math.abs(t['ci.lb'][0]-p1['ci.lb'][i])>1e-6)note('CR2 vs intercept',JSON.stringify([t['ci.lb'][0],p1['ci.lb'][i],t.ddf,r.ddf]));
 const fd=N.predictRmaMv(f,{robust:r});if(!fd.pred.every(Number.isFinite))note('fitted NaN','');
 // contrasts between moderator only rows (intercept 0)
 }}
console.log(c);
// metacont SMD J continuity vs exact asymptotic
const J=df=>{// product formula by high accuracy: lgamma ratio asymptotic
 const a=(df-1)/2;/* Gamma(a+1/2)/Gamma(a) = sqrt(a)(1-1/(8a)+1/(128a^2)+5/(1024a^3)-21/(32768a^4)) */return Math.sqrt(a)*(1-1/(8*a)+1/(128*a*a)+5/(1024*a**3)-21/(32768*a**4))/Math.sqrt(df/2)*1};
for(const n of [400,500,501,502,503,1000,1e5,1e7,1e8,1e10]){const g=N.metacont([n,50],[1,1],[1,1],[n,50],[0.5,.3],[1,1],{sm:'SMD'});const df=2*n-2;const j=J(df);const te=j*.5;const share=(Math.expm1(2*Math.log1p(j-1))*df+2)/(df*j*j);console.log(n,g.TE[0],te,rel(g.TE[0],te),g.seTE[0],rel(g.seTE[0],Math.sqrt(2/n+share*te*te)))}
