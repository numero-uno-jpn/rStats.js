import {N,M,O,rng,tr} from './lib.mjs';
const S=+process.argv[2],t0=Date.now(),st={},inc=k=>st[k]=(st[k]||0)+1;let sh=0;const Z=1.959963984540054;
export function own(time,stat,X,o,b,V,z){const n=time.length,p=b.length;const lab=o.strata?[...new Set(o.strata)].sort():[0];const out={time:[],H:[],se:[]};const w=o.weights??time.map(()=>1);
 const L=X.map(r=>r.reduce((s,v,j)=>s+(v-z[j])*b[j],0));
 for(const s of lab){const id=[...time.keys()].filter(i=>!o.strata||o.strata[i]===s);const ts=[...new Set(id.map(i=>time[i]))].sort((a,b)=>a-b);let terms=[];
  for(const t of ts){const R=id.filter(i=>time[i]>=t&&(!o.start||o.start[i]<t));const D=R.filter(i=>time[i]===t&&stat[i]);if(D.length){const dw=D.reduce((a,i)=>a+w[i],0);const m=Math.max(...R.map(i=>L[i]));const K=o.ties==='breslow'?1:D.length;
    for(let k=0;k<K;k++){let d0=0;const d1=new Array(p).fill(0);for(const i of R){const e=(o.ties!=='breslow'&&time[i]===t&&stat[i]?1-k/D.length:1)*w[i]*Math.exp(L[i]-m);d0+=e;for(let a=0;a<p;a++)d1[a]+=e*(X[i][a]-z[a])}
     terms.push({lh:Math.log(dw/K)-Math.log(d0)-m,lv:Math.log(dw/K)-2*Math.log(d0)-2*m,q:d1.map(v=>-v/d0)})}}
   if(!terms.length){out.H.push(0);out.se.push(0)}else{const m=Math.max(...terms.map(v=>v.lh));const H=terms.reduce((a,v)=>a+Math.exp(v.lh-m),0);const v1=terms.reduce((a,v)=>a+Math.exp(v.lv-2*m),0);const q=b.map((_,a)=>terms.reduce((s,v)=>s+Math.exp(v.lh-m)*v.q[a],0));let Q=0;for(let a=0;a<p;a++)for(let c=0;c<p;c++)Q+=q[a]*q[c]*V[a][c];out.H.push(H*Math.exp(m));out.se.push(Math.exp(m)*Math.sqrt(v1+Q))}
   out.time.push(t)}}
 return out}
const lim=(s,e,t)=>{const c=(a)=>Math.min(1,Math.max(0,a));if(t==='log')return[s*Math.exp(-Z*e),Math.min(1,s*Math.exp(Z*e))];if(t==='plain')return[Math.max(0,s-Z*e*s),Math.min(1,s+Z*e*s)];const l=Math.log(-Math.log(s)),q=e/Math.log(s);return[Math.exp(-Math.exp(l-Z*q)),Math.exp(-Math.exp(l+Z*q))]};
const main=process.argv[1].endsWith('s1.mjs');
if(main){for(let it=0;Date.now()-t0<40000;it++){const u=rng(S*1e6+it);const n=5+u.i(20),p=1+u.i(2);const time=Array.from({length:n},()=>1+u.i(12)),stat=time.map(()=>+(u()<.65));if(!stat.includes(1))continue;
 const target=u.pick([1,10,100,250,290,299,301,310,400,600,800]);const X=time.map(()=>Array.from({length:p},()=>u.n()*(u()<.1?5:1)));const b=X[0].map(()=>u.n());const lr=X.map(r=>r.reduce((s,v,j)=>s+v*b[j],0));const rg=Math.max(...lr)-Math.min(...lr);const mode=u.i(3);if(mode)b.forEach((v,j)=>b[j]=v*target/rg*(1+u()));
 const o={ties:u.pick(['efron','breslow']),init:b,control:{iterMax:0}};if(u()<.4)o.strata=time.map(()=>u.pick(['a','b']));if(u()<.4)o.start=time.map(t=>t-1-u.i(4));if(u()<.4)o.weights=time.map(()=>u.pick([1,2,3]));
 const zs=[X[u.i(n)],X[0].map(()=>u.n()*2)];const ct=u.pick(['log','plain','log-log']);
 const f=tr(()=>N.survfitCoxph(time,stat,X,{...o,newdata:zs,confType:ct}));if(f.err){inc('err '+f.err.slice(0,50));const g=tr(()=>O.survfitCoxph(time,stat,X,{...o,newdata:zs,confType:ct}));if(!g.err&&sh++<5)console.log('ERR new only',it,f.err);continue}
 if(f.fit.var.some(r=>r.some(v=>!Number.isFinite(v)||Math.abs(v)>1e3||v===0))){inc('bigV');continue}const g=tr(()=>O.survfitCoxph(time,stat,X,{...o,newdata:zs,confType:ct}));
 zs.forEach((z,c)=>{const e=own(time,stat,X,o,f.fit.coefficients,f.fit.var,z);inc('curves');
  e.H.forEach((H,j)=>{const s=Math.exp(-H);const [lo,up]=lim(s,e.se[j],ct);const chk=(nm,a,b2,abs)=>{const ok=Object.is(a,b2)||Math.abs(a-b2)<=1e-7*Math.max(Math.abs(a),Math.abs(b2))+abs;if(!ok){inc('BAD '+nm);if((st['BAD '+nm]<5))console.log('BAD',nm,'it',it,'c',c,'j',j,'t',f.time[j],a,'own',b2,'old',g.err??g[nm][c][j],'H',H,'range',(Math.max(...lr)-Math.min(...lr)),target,JSON.stringify({ties:o.ties,st:!!o.strata,start:!!o.start,ct}),'V',JSON.stringify(f.fit.var).slice(0,80),'fl',f.fit.warnings)}};
   chk('cumhaz',f.cumhaz[c][j],H,1e-300);chk('surv',f.surv[c][j],s,1e-300);chk('stdErr',f.stdErr[c][j],e.se[j],1e-290);
   if(H>0&&s>0&&s<1){chk('lower',f.lower[c][j],lo,1e-12);chk('upper',f.upper[c][j],up,1e-12)}});
 });
}console.log(st)}
