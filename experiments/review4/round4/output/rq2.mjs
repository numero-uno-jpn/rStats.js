import {N,M,O,rng,nrm,T} from './c.mjs';
const r=rng(12);const cnt={},ex={};const add=(k,v)=>{cnt[k]=(cnt[k]||0)+1;(ex[k]??=[]).length<3&&ex[k].push(JSON.stringify(v))};const t0=Date.now();
while(Date.now()-t0<30000){cnt.n=(cnt.n||0)+1;
 const n=[8,12,20,40,80][Math.floor(r()*5)];const off=[0,0,2000,45000,1e6][Math.floor(r()*5)];const kind=Math.floor(r()*5);const dec=10**Math.floor(r()*3);
 const x=Array.from({length:n},()=>off+Math.round(r()*20*dec)/dec),x2=Array.from({length:n},()=>Math.round(r()*50)/10),g=x.map((_,i)=>"ab"[i%2]);
 const noise=[0,0,1e-3,.1,2][kind];const y=x.map((v,i)=>Math.round((3+.7*(v-off)+(kind==1?0:.2*x2[i])+noise*nrm(r))*1e6)/1e6);
 const f=["y ~ x","y ~ x + x2","y ~ x + g","y ~ x*x2","y ~ x + I(x^2)"][Math.floor(r()*5)];const tau=[.5,.25,.9][Math.floor(r()*3)];
 const seed=1+Math.floor(r()*1e4);const run=(L,d)=>T(()=>{const fit=L.rq(f,d,{tau});L.setSeed(seed);return L.rqSummary(fit,{se:"boot",R:60})});
 const d={x,x2,g,y};const [a,m,b]=[N,M,O].map(L=>run(L,d));if(a.err||b.err){if(!!a.err!=!!b.err)add("err "+(a.err??b.err),[f,off,a.err,b.err]);continue}
 const exact=kind==0&&f!="y ~ x"&&f!="y ~ x + g"&&f!="y ~ x + I(x^2)"||kind==1;
 a.coefficients.forEach((c,j)=>{const o=b.coefficients[j],mm=m.coefficients[j];const scale=[Math.max(...y.map(Math.abs))];
  if(kind>=2&&c.stdError===0&&o.stdError>0)add("zeroed noisy kind"+kind+" "+f+" off"+off,[n,c,o,d]);
  if(kind>=2&&Math.abs(c.stdError-o.stdError)>1e-9*o.stdError+1e-15&&c.stdError!==0)add("se differs old "+f+" off"+off+" mid"+(Math.abs(c.stdError-mm.stdError)<1e-9*c.stdError),[n,c,o]);
  if(kind==0&&!exact&&c.stdError===0&&o.stdError>1e-6)add("zeroed kind0",[f,c,o,d]);
  if(exact&&c.stdError!==0)add("nonzero exact "+f+" off"+off,[n,dec,c.term,c.stdError,mm.stdError,o.stdError,c.statistic,c.pValue,d.x.length<13?d:0,tau,seed]);
  if(exact&&c.stdError===0&&!(c.statistic!==c.statistic||Math.abs(c.statistic)===Infinity))add("stat",[c]);
  if(exact&&c.term=="x2"&&kind==1&&c.stdError===0&&c.statistic===c.statistic)add("x2 coefficient 0 stat not NaN off"+off+f,[c]);
 })}
console.log(cnt);for(const k in ex)console.log(k,"\n   "+ex[k].map(s=>s.slice(0,420)).join("\n   "));
