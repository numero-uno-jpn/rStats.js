// coxph#509 of the tester at several origins and units, all functions that use the baseline hazard, against the first
import {makeCase} from '../../../../../../../rstats-fuzz/src/cases.mjs';import {diff} from './diffonly.mjs';
const [lib]=process.argv.slice(2);const R=await import(lib);const d0=makeCase('coxph',509).frames.d;console.log(Object.keys(R).filter(k=>/cox|surv|crr|haz|frail/i.test(k)).join());
const T=f=>{try{return f()}catch(e){return {error:e.message.slice(0,90)}}};
const out={};for(const [o,u] of [[1e5,1],[0,1],[1e5,1e-3],[0,1e-4],[2e5,1]]){const x=d0.x1.map(v=>(v-1e5+o)*u);const d={...d0,x1:x,start:d0.time.map((t,i)=>i%3?0:t/2),cause:d0.status.map((s,i)=>s?(i%4?1:2):0),id:d0.time.map((_,i)=>'i'+i%9)};
 const X=x.map((v,i)=>[v,+(d.g[i]==='drug2'),+(d.g[i]==='placebo')]);const nd={x1:[x[0],x[32],x[5]],g:['drug','drug2','placebo'],h:['A','B','A']};
 const res={};for(const [n,f] of [['strata','Surv(time, status) ~ x1 + g + strata(h)'],['plain','Surv(time, status) ~ x1 + g'],['ss','Surv(start, time, status) ~ x1 + g'],['frailty','Surv(time, status) ~ x1 + g + frailty(id)']]){const m=T(()=>R.coxph(f,d));if(m.error){res[n]=m;continue}
  res[n+'.fit']=m.loglik;for(const [k,o2] of [['mean',{}],['nd',{newdata:{x1:nd.x1,g:nd.g}}],['loglog',{confType:'log-log'}]])res[n+'.'+k]=T(()=>{const c=R.survfitCoxph(m,o2);return {s:c.surv,e:c.stdErr,l:c.lower,u:c.upper,h:c.cumhaz,m:c.median}});
  for(const ty of ['martingale','deviance','score','schoenfeld','dfbeta','scaledsch'])res[n+'.'+ty]=T(()=>{const v=R.coxphResiduals(m,{type:ty});return Array.isArray(v)?(ty==='martingale'||ty==='deviance'?v:v.map(r=>Array.isArray(r)?r.slice(1):r)):0})
  res[n+'.zph']=T(()=>R.coxZph(m).table.map(r=>r.slice?r.slice():r))}
 res.crr=T(()=>{const m=R.crr(d.time,d.cause,X);return {l:m.loglik,r:m.pValue,p:R.predictCrr?.(m,[X[0],X[32],X[5]]),q:m.bfitj}});
 res.coxme=T(()=>{const m=R.coxme('Surv(time, status) ~ x1 + g + (1 | id)',d);return {l:m.loglik,r:m.ranef}});out[o+'*'+u]=res}
const ks=Object.keys(out);const base=out[ks[1]];for(const [k,v] of Object.entries(base)){const nan=JSON.stringify(v).match(/null/g)?.length??0;console.log(k,v.error??'',nan?'NaN:'+nan:'',ks.map(q=>{const D=diff(v,out[q][k],1e-5);const e=out[q][k].error;return e&&!v.error?'ERR '+e:D.length?D.length+' '+D[0].join(' '):'='}).join(' | '))}
