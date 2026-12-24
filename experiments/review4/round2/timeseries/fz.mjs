import {gen,run,check,desc} from './gen.mjs';
const [,,which,a,b]=process.argv;const lib=await import('../lib/'+which+'.mjs');const T=Date.now();let cnt=0,err={};
for(let s=+a;s<+b;s++){if(Date.now()-T>52000){console.log('stopped at',s);break}
 const c=gen(s);const R=[];for(const[lv,o]of[[0,0],[30,0],[700,1],[12000,1],[-3e5,1]]){try{const {f,pr}=run(lib,c,lv,o);let k;try{k=check(c,f,pr,lv)}catch(e){k={err:e.message}}R.push({lv,f,pr,k})}catch(e){R.push({lv,e:e.message.slice(0,70)})}}
 cnt++;const msgs=[];const es=R.filter(r=>r.e);if(es.length)msgs.push('ERR '+es.map(r=>r.lv+':'+r.e).join('|'));
 const ok=R.filter(r=>!r.e);
 for(const r of ok){const k=r.k;if(k.err){msgs.push(r.lv+' orc '+k.err);continue}
  if(c.method!=='CSS'&&(Math.abs(r.f.loglik-k.ll)>0.012||Math.abs(r.f.sigma2/k.s2-1)>0.01||r.f.nobs!==k.nu))msgs.push(`${r.lv}: ll ${r.f.loglik.toFixed(4)}/${k.ll.toFixed(4)} s2 ${r.f.sigma2.toPrecision(5)}/${k.s2.toPrecision(5)} nobs${r.f.nobs}/${k.nu}`);
  if(!(k.dp<0.02)||!(k.dse<0.01))msgs.push(`${r.lv}: dp ${k.dp.toFixed(4)} dse ${k.dse.toFixed(4)}`)}
 if(ok.length>1){const L=ok.map(r=>c.method==='CSS'?-Math.log(r.f.sigma2):r.f.loglik);if(Math.max(...L)-Math.min(...L)>0.015)msgs.push('LL '+ok.map((r,i)=>r.lv+':'+L[i].toFixed(4)).join(' '));
  const nf=ok[0].f.varCoef.length;for(let i=0;i<nf;i++){const v=ok.map(r=>Math.sqrt(r.f.varCoef[i][i]));const mx=Math.max(...v),mn=Math.min(...v);if(!(mx/mn<1.05)&&Number.isFinite(mx-mn)||(v.some(Number.isNaN)&&!v.every(Number.isNaN)))msgs.push('SE'+i+' '+v.map(x=>x.toPrecision(4)).join(' '))}}
 if(msgs.length)console.log(desc(c)+'\n   '+msgs.join('\n   '))}
console.log('cases',cnt);
