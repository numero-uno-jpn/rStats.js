// coxph with narrow covariates far from 0: every consumer against the fit at the origin. node cox-origins.mjs [N|O]
import {N,O,rng,data} from './h.mjs';
const L=process.argv[2]==='O'?O:N;
const flat=a=>Array.isArray(a)?a.flat(9):[a];
const rel=(a,b)=>{a=flat(a);b=flat(b);if(a.length!==b.length)return Infinity;const big=Math.max(...b.map(v=>Number.isFinite(v)?Math.abs(v):0));return Math.max(0,...a.map((v,i)=>Object.is(v,b[i])||v===b[i]?0:Number.isNaN(v)||Number.isNaN(b[i])?Infinity:Math.abs(v-b[i])/(big||1)))};
const errors=new Set();const out={};const put=(k,v,at)=>{if(!(out[k]?.[0]>=v))out[k]=[v,at]};
const only=process.argv[3]?.split(',');const kinds={plain:['Surv(time,status)',{}],bres:['Surv(time,status)',{ties:'breslow'}],exact:['Surv(time,status)',{ties:'exact'}],start:['Surv(start,time,status)',{}],weights:['Surv(time,status)',{weights:'wf'}],cluster:['Surv(time,status)',{},'+cluster(id)'],startcl:['Surv(start,time,status)',{},'+cluster(id)'],strata:['Surv(time,status)',{},'+strata(s)'],offset:['Surv(time,status)',{},'+offset(w)'],frailty:['Surv(time,status)',{},'+frailty(id)'],tt:['Surv(time,status)',{tt:(x,t)=>x.map?x.map((v,i)=>v*Math.log((Array.isArray(t)?t[i]:t)+1)):v*Math.log(t+1)},'+tt(x)']};
const fs=['x+I(x^2)','x*z','(x+I(x^2))*z'];
for(let s=1;s<=4;s++)for(const hw of [3,15,60]){const r=rng(s),d=data(r,60,{ties:s%2===0}),X=d.x.map(()=>Math.round((2*r()-1)*hw*4)/4);
for(const f of fs)for(const kind in kinds){if(only?!only.includes(kind):kind==='frailty'||kind==='tt')continue;const [y,opt,more='']=kinds[kind];if(kind==='exact'&&s%2)continue;
 const go=o=>{const D={...d,x:X.map(v=>v+o)},nd={x:[-hw/2,hw].map(v=>v+o),z:[0,1]};const c=L.coxph(y+'~'+f+more,D,opt);
  const res={nan:c.coefficients.map(v=>Number.isNaN(v)?1:0).reduce((a,b)=>a+b,0),ll:c.loglik,top:c.coefficients.at(-1),z:c.z.at(-1),se:c.se.at(-1),wald:c.wald,score:c.score,lp:c.linearPredictors.map((v,i,a)=>v-a[0]),iter:c.iter,rscore:c.rscore??0};
  const T=(k,g)=>{try{res[k]=g()}catch(e){res[k]=String(e.message);if(!o)errors.add(k+': '+e.message)}};
  if(kind!=='offset'&&!more.includes('cluster'))T('surv',()=>{const S=L.survfitCoxph(c,{newdata:nd});return [S.surv,S.stdErr.map(v=>v.map(e=>Number.isFinite(e)?Math.min(e,99):0))]});
  for(const t of ['martingale','partial','schoenfeld','scaledsch','dfbeta','dfbetas','score'])T(t,()=>{const m=L.coxphResiduals(c,{type:t});return t==='partial'?m.map((v,i)=>v.reduce((a,b)=>a+b,0)-(i>=0?m[0].reduce((a,b)=>a+b,0):0)):m.map(v=>v[t==='schoenfeld'||t==='score'?0:v.length-1])});
  T('zph',()=>{const Z=L.coxZph(c);return [Z.chisq.slice(-1),f==='(x+I(x^2))*z'?0:Z.y.map(v=>v.at(-1)),f==='(x+I(x^2))*z'?0:Z.var.at(-1).at(-1)]});
  T('zphc',()=>{const Z=L.coxZph(c,{terms:false});return [Z.chisq.at(-1),Z.y.map(v=>v.at(-1))]});
  T('em',()=>{const S=L.emmSummary(L.contrast(L.emmeans(c,'x',{at:{x:nd.x}}),'pairwise'),{infer:true});return [S.data.SE,S.data.estimate]});
  T('emz',()=>{const S=L.emmSummary(L.contrast(L.emmeans(c,'z',{at:{x:[nd.x[1]]}}),'pairwise'));return f==='x+I(x^2)'?0:[S.data.SE,S.data.estimate]});
  T('emt',()=>{const S=L.emmSummary(L.emtrends(c,'x',{var:'x',at:{x:nd.x}}));return [S.data.SE,S.data['x.trend']]});
  T('joint',()=>{const S=L.jointTests(L.contrast(L.emmeans(c,'x',{at:{x:[nd.x[0],nd.x[1],nd.x[0]+hw/3]}}),'poly'));return S.data['F.ratio']});
  return res};
 const a=go(0);for(const o of [2000,45000,2.46e6]){if(kind==='plain'||true){const b=go(o);for(const k in a)put(o+' '+k,rel(b[k],a[k]),[s,hw,f,kind].join())}}}}
for(const k in out)console.log(k.padEnd(22),out[k][0].toExponential(1),out[k][1]);
console.log([...errors].join('\n'));
