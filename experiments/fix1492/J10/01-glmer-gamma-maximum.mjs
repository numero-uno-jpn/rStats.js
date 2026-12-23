import * as O from './old.mjs'; import * as N from './new.mjs'; import {rng,norm} from './u.mjs';
import fs from 'fs';
const c=JSON.parse(fs.readFileSync(process.argv[2]+'/test/fixtures/glmer.json')).cases[27];
const y=c.args.data.y.map(Number),x=c.args.data.x.map(Number),g=c.args.data.g,n=y.length,lv=[...new Set(g)];
const lg=N.lgamma??N.lgammafn;
function D(th,b0,b1){let ld=0,dev=0,us=0;const mus=Array(n);
 for(const l of lv){const I=g.flatMap((v,i)=>v===l?[i]:[]);const e=I.map(i=>b0+b1*x[i]);
  // u with all eta > 0, convex? minimise by golden search on a fine grid
  const lo=th>0?-Math.min(...e)/th:-50;const h=u=>{let s=u*u;for(let k=0;k<I.length;k++){const et=e[k]+th*u;if(et<=0)return Infinity;const m=1/et,yy=y[I[k]];s+=-2*(Math.log(yy/m)-(yy-m)/m)}return s};
  let best=0,bv=Infinity;for(let k=0;k<=400;k++){const u=Math.max(lo,-8)+k*(16/400);const v=h(u);if(v<bv){bv=v;best=u}}
  let a=best-.04,b=best+.04;for(let k=0;k<80;k++){const p=a+.381966*(b-a),q=b-.381966*(b-a);if(h(p)<h(q))b=q;else a=p}
  const u=(a+b)/2;if(h(u)===Infinity)return Infinity;let w=0;I.forEach((i,k)=>{const m=1/(e[k]+th*u);mus[i]=m;w+=m*m});ld+=Math.log(1+th*th*w);us+=u*u;dev+=h(u)-u*u}
 const d=dev/n;let ll=0;for(let i=0;i<n;i++){const k=1/d;ll+=k*Math.log(k*y[i]/mus[i])-k*y[i]/mus[i]-Math.log(y[i])-lg(k)}
 return ld+us-2*ll+2}
const f=N.glmer(c.args.formula,{y,x,g},{family:'Gamma'});
console.log('fit',-2*f.logLik,'independent',D(f.theta[0],...f.fixef));
const nm=(s)=>{let P=[s,...s.map((v,i)=>s.map((w,j)=>i===j?w*1.3+.01:w))].map(p=>[p,D(Math.abs(p[0]),p[1],p[2])]);for(let it=0;it<400;it++){P.sort((a,b)=>a[1]-b[1]);const w=P[3],m=[0,1,2].map(j=>(P[0][0][j]+P[1][0][j]+P[2][0][j])/3);const t=k=>{const p=m.map((v,j)=>v+k*(w[0][j]-v));return[p,D(Math.abs(p[0]),p[1],p[2])]};let r=t(-1);if(r[1]<P[0][1]){const e=t(-2);if(e[1]<r[1])r=e}else if(r[1]>=P[2][1])r=t(r[1]<w[1]?-.5:.5);if(r[1]<w[1])P[3]=r;else P=P.map((p,i)=>i?(q=>[q,D(Math.abs(q[0]),q[1],q[2])])(p[0].map((v,j)=>(v+P[0][0][j])/2)):p)}P.sort((a,b)=>a[1]-b[1]);return P[0]};
const r=rng(3);let best=[0,Infinity];for(let k=0;k<25;k++){const s=[2*r(),.05+1.5*r(),.3*(r()-.3)];const q=nm(s);if(q[1]<best[1])best=q}
console.log('best of 25 independent Nelder-Mead searches',best);
// random data: old errors
let nf=0,still=0,worse=0,bit=0,diff=0;
for(const [family,link] of [['Gamma','inverse'],['Gamma','identity'],['inverse.gaussian','1/mu^2']]) {nf=still=worse=bit=diff=0;
for(let seed=1;seed<=120;seed++){const r=rng(seed),b=Array.from({length:6},()=>.15*norm(r)),d={y:[],x:[],g:[]};for(let i=0;i<36;i++){const xx=3*r();const e=Math.max(.12,.4+.3*xx+b[i%6]);const m=link==='inverse'?1/e:link==='identity'?e:1/Math.sqrt(e);d.x.push(xx);d.g.push('g'+i%6);d.y.push(Math.max(.05,m*Math.exp(.25*norm(r))))}
 const run=(R,o={})=>{try{return R.glmer('y~x+(1|g)',d,{family,link,...o})}catch(e){return e.message}};
 const a=run(O),q=run(N);
 if(typeof a==='string'){nf++;if(typeof q==='string'){still++;if(still<4)console.log(q);continue}
  for(const t of [.02,.1,.3,.6]){const z=run(N,{start:{theta:[t]}});if(typeof z!=='string'&&z.logLik>q.logLik+1e-6){worse++;console.log(seed,z.logLik,q.logLik,z.theta,q.theta);break}}
 } else JSON.stringify(a)===JSON.stringify(q)?bit++:diff++}
console.log(family,link,{nf,still,worse,bit,diff})}
