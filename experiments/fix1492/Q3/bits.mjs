// node bits.mjs <bundle now> <bundle before>
import {rng} from '../../review4/round2/robustord/rng.mjs';const N=await import(process.argv[2]),O=await import(process.argv[3]);N.setWarningHandler(()=>{});O.setWarningHandler(()=>{});
// ordinary data: every number of nls/port, clm, clmm, polr and their consumers, now against before
const flat=(v,o=[],d=0)=>{if(typeof v==='number')o.push(v);else if(Array.isArray(v))v.forEach(e=>flat(e,o,d+1));else if(v&&typeof v==='object'&&d<6)for(const k of Object.keys(v))if(k!=='iterations'&&k!=='niter')flat(v[k],o,d+1);return o};
const count={};const cmp=(k,f)=>{const g=L=>{try{return flat(f(L))}catch(e){return e.message}};const a=g(N),b=g(O);const c=count[k]??={same:0,close:0,far:0,worst:0};
 if(typeof a==='string'||typeof b==='string'){a===b?c.same++:(c.far++,console.log(k,typeof a==='string'?a:'numbers','| before',typeof b==='string'?b:'numbers'));return}
 if(a.length!==b.length){c.far++;c.len=[a.length,b.length];return}a.forEach((v,i)=>{if(Object.is(v,b[i]))return c.same++;const r=Math.abs(v-b[i])/(1e-3+Math.abs(b[i]));if(r<1e-6)c.close++;else c.far++;c.worst=Math.max(c.worst,r||0)})};
for(let s=1;s<=9;s++){const R=rng(s),n=R.pick([40,80]);const x=Array.from({length:n},()=>R.nrm()),z=x.map(()=>R.u()*10),g=x.map(()=>R.pick(['a','b'])),id=x.map(()=>'s'+R.int(1,8));
 const y=x.map((v,i)=>['p','q','r','s'][Math.min(3,Math.max(0,Math.floor(2+v*.6+(g[i]==='b')*.5+R.nrm()*.9)))]);const d={x,z,g,id,y};
 for(const f of ['y ~ x + g','y ~ x*z','y ~ x + I(x^2)']){for(const o of [{},{link:'probit'},{scale:'~ g'},{nominal:'~ g'},{scale:'~ z'}]){const t='clm '+JSON.stringify(o);
  cmp(t+' fit',L=>{const m=L.clm(f,d,o);return [m.logLik,m.beta,L.clmSummary(m).coefficients]});cmp(t+' confint',L=>L.clmConfint(L.clm(f,d,o)).values);
  cmp(t+' predict',L=>L.clmPredict(L.clm(f,d,o),{newdata:d,type:'prob',seFit:true,interval:true}));if(s<8)cmp(t+' emmeans',L=>L.emmeans(L.clm(f,d,o),f.includes('g')?'g':'x',{mode:'prob'}))}
  cmp('polr',L=>{const m=L.polr(f,d);return [L.polrSummary(m).coefficients,L.polrConfint(m).values]});}
 if(s<5)cmp('clmm',L=>L.clmmSummary(L.clmm('y ~ x + g + (1|id)',d)));
 const u=Array.from({length:12},(_,i)=>.3+i*.5+R.u()*.2),v=u.map(a=>4*Math.exp(-.5*a)+1+.1*R.nrm());for(const up of [Infinity,3.5])cmp('nls port',L=>{const m=L.nls('v ~ a*exp(-b*u)+c',{u,v},{algorithm:'port',start:{a:3,b:.4,c:.5},upper:{a:up,b:5,c:9},lower:{a:0,b:0,c:-9}});return [m.coefficients,m.covariance,m.deviance]});
 cmp('nls',L=>{const m=L.nls('v ~ a*exp(-b*u)+c',{u,v},{start:{a:3,b:.4,c:.5}});return [m.coefficients,m.covariance,L.nlsConfint(m).values]})}
console.log(Object.entries(count).map(([k,c])=>k+' '+JSON.stringify(c)).join('\n'));
