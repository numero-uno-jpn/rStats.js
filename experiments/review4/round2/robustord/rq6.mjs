import {rng} from './rng.mjs';
const L={};for(const k of ['new','mid','old'])L[k]=await import(`../lib/${k}.mjs`);
console.warn=()=>{};let cnt={},shown=0;const bump=(k,v=1)=>cnt[k]=(cnt[k]??0)+v;const T0=Date.now();
const eq=(a,b,tol)=>a===b||Math.abs(a-b)<=tol*(1e-6+Math.abs(b))||(Number.isNaN(a)&&Number.isNaN(b));
const tr=(f)=>{try{return f()}catch(e){return e.message}};
for(let seed=1;Date.now()-T0<52000;seed++){const R=rng(seed);const n=R.pick([15,30,60,200]);const tie=R.u()<.3;
 const u=Array.from({length:n},()=>tie?R.int(0,8):R.u()*8);const g=Array.from({length:n},()=>R.pick(['a','b']));
 const y=u.map((v,i)=>{const e=v*.5+(g[i]==='b')*1+R.nrm()*1.5;return tie&&R.u()<2?Math.round(e*2)/2:e});
 const f=R.pick(['y ~ x','y ~ x*g','y ~ x + I(x^2)','y ~ 0 + g + x']);const t=R.pick([.5,.25,.75,.4]);
 const w=R.u()<.3?u.map(()=>R.int(1,3)):undefined;
 const [o,s,nm]=R.pick([[2010,1,'yr'],[45000,1,'date'],[1.7e12,864e5,'ms'],[0,1e-6,'small']]);
 const run=(lib,o,s)=>{const L1=L[lib];const x=u.map(v=>o+s*v);const N=L1;const d={x,y,g,...(w?{w}:{})};const O={tau:t,...(w?{weights:'w'}:{})};const fit=tr(()=>N.rq(f,d,O));if(typeof fit==='string')return{fit};const nx={x:[1,4,7].map(v=>o+s*v),g:['a','b','a']};
  const last=c=>{const r=c.at?.(-1);return r};const top=f.includes('^2')?s*s:s;const sc=f==='y ~ 0 + g + x'?s:top;const S=(se,ex={})=>tr(()=>{const c=last(N.rqSummary(fit,{se,...ex}).coefficients);return [c.estimate*sc,(c.stdError)*sc]});
  const out={est:S('nid').slice?.(0,1)??0,fitv:tr(()=>N.rqPredict(fit,nx)),nid:S('nid'),pi:tr(()=>{const q=N.rqPredictInterval(fit,nx,{interval:'confidence'});return [...q.lower??[],...q.upper??[]].flat()}),pd:tr(()=>{const q=N.rqPredictInterval(fit,nx,{interval:'confidence',type:'direct'});return [...q.lower??[],...q.upper??[]].flat()})};
  if(!w){out.ker=S('ker');}
  const red=tr(()=>N.rq(f==='y ~ 0 + g + x'?'y ~ 0 + g':f==='y ~ x'?'y ~ 1':'y ~ x',d,O));out.an=tr(()=>{const a=N.rqAnova(fit,red);return [a.statistic??a.fStatistic??a.F,a.pValue]});
  const f2=tr(()=>N.rq(f,d,{...O,tau:[.25,.5,.75]}));out.an2=tr(()=>{const a=N.rqAnova(f2);return [a.statistic??a.fStatistic??a.F,a.pValue]});
  return out};
 const a=run('new',0,1);for(const lib of ['new','old']){const b=run(lib,o,s);if(b.fit){bump(`${lib} ${nm} ${f} ${tie} fit err ${b.fit.slice(0,50)}`);continue}
 const same=Array.isArray(a.fitv)&&Array.isArray(b.fitv)&&a.fitv.every((v,i)=>eq(v,b.fitv[i],1e-5));if(!same){bump(`${lib} ${f} tie${tie} other fit`);continue}
 for(const q in a){const p=a[q],r=b[q];const ok=typeof p==='string'||typeof r==='string'?p===r:p.every((v,i)=>eq(v,r[i],1e-4));bump(`${lib} ${q} ${ok?'ok':'DIFF '+nm+' '+f+' tie'+tie}`);
  if(!ok&&lib==='new'&&shown++<12)console.log(seed,nm,f,n,t,!!w,'tie',tie,q,JSON.stringify(p),JSON.stringify(r))}}
}
console.log(Object.entries(cnt).sort().map(e=>e.join(': ')).join('\n'));
