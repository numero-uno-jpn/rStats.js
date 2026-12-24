import {gen,run,check,desc} from './gen.mjs';import {identified} from './rank.mjs';
const [,,which,a,b,mode]=process.argv;const lib=await import('../lib/'+which+'.mjs');const T=Date.now();let cnt=0,st={err:0,okerr:0,bad:0},mx=[0,0,0,0];
for(let s=+a;s<+b;s++){if(Date.now()-T>54000){console.log('stopped at',s);break}
 const c=gen(s);if(mode==='css'?c.method!=='CSS':c.method==='CSS')continue;const id=identified(c);const R=[];
 for(const[lv,o]of[[0,0],[300,1],[6000,1],[-3e5,1]]){try{const {f,pr}=run(lib,c,lv,o);let k;try{k=check(c,f,pr,lv)}catch(e){k={err:e.message}}R.push({lv,f,pr,k})}catch(e){R.push({lv,e:e.message.slice(0,90)})}}
 cnt++;const msgs=[];const es=R.filter(r=>r.e);if(es.length){st.err++;const col=es.every(r=>r.e.includes('collinear'))&&es.length===R.length;if(col&&id<1e-9)st.okerr++;else msgs.push('ERR id='+id.toExponential(2)+' '+es.map(r=>r.lv+':'+r.e).join('|'))}
 else if(id<1e-9)msgs.push('NOT DETECTED id='+id);
 const ok=R.filter(r=>!r.e);const tiny=ok.some(r=>r.f.sigma2<0.02);
 for(const r of ok){const k=r.k;if(k.err){if(mode!=='css')msgs.push(r.lv+' orc '+k.err);continue}
  if(mode!=='css'&&r.f.nobs===k.nu&&(Math.abs(r.f.loglik-k.ll)>0.02||Math.abs(r.f.sigma2/k.s2-1)>0.01))msgs.push(`${r.lv}: ll ${r.f.loglik.toFixed(4)}/${k.ll.toFixed(4)} s2 ${r.f.sigma2.toPrecision(5)}/${k.s2.toPrecision(5)}`);
  if(!tiny&&(!(k.dp<0.03)||!(k.dse<0.01)))msgs.push(`${r.lv}: dp ${k.dp.toFixed(4)} dse ${k.dse.toFixed(4)}`)}
 if(ok.length>1&&!tiny){const L=ok.map(r=>c.method==='CSS'?-Math.log(r.f.sigma2)*r.f.nobs/2:r.f.loglik);if(Math.max(...L)-Math.min(...L)>0.02)msgs.push('LL '+ok.map((r,i)=>r.lv+':'+L[i].toFixed(4)).join(' '));
  const nf=ok[0].f.varCoef.length;for(let i=0;i<nf;i++){const v=ok.map(r=>Math.sqrt(r.f.varCoef[i][i]));const M=Math.max(...v),m=Math.min(...v);if((Number.isFinite(M-m)&&M/m>1.15)||(v.some(Number.isNaN)&&!v.every(Number.isNaN)))msgs.push('SE '+ok[0].f.coefNames[i]+' '+v.map(x=>x.toPrecision(4)).join(' '))}}
 if(msgs.length){st.bad++;console.log(desc(c)+(tiny?' TINY':'')+'\n   '+msgs.join('\n   '))}}
console.log('cases',cnt,st);
