// random models, origins, units, offsets: worst differences from the fit at the origin
import {data,tr,rng} from './h.mjs';const L=await import(`./${process.argv[2]}.mjs`);L.setWarningHandler(()=>{});const r=rng(+process.argv[4]||5),pick=a=>a[Math.floor(r()*a.length)];
const tally={},bad=[];let t0=Date.now();
for(let i=0;i<+process.argv[3];i++){const k=pick(['clm','clm','clm','polr']);const N=pick([40,80,200]);const s=Math.floor(r()*1e6);const d=data(s,N);
 const f='y ~ '+pick(['x + z','z*g','x*z','z*h + x','z + I(z^2)','x*z*h','g + x','z:h + h'])+pick(['','',' + offset(o)']);
 const o=k==='polr'?{method:pick(['logistic','probit','cloglog','loglog'])}:{link:pick(['logit','probit','cloglog','loglog']),threshold:pick(['flexible','flexible','symmetric','equidistant'])};
 if(k==='clm'){const q=pick([0,0,1,2,3,4]);if(q===1)o.scale='~ z';if(q===2)o.scale='~ z*h';if(q===3)o.nominal=pick(['~ z','~ z*h','~ h']);if(q===4){o.scale='~ z';o.nominal='~ h'}}
 const c=pick([0,100,2000,45000,2.46e6]),u=pick([1,1,1e-3,1e4,1e-6]);let off=pick([0,3,1000]);if(!f.includes('offset'))off=0;
 // a non-constant offset and a scale covariate: the origin is in the model
 if(f.includes('offset')&&o.scale){if(c!==0)o.shiftless=1}
 const sl=o.shiftless;delete o.shiftless;const c1=sl?0:c;
 if(f.includes('^2')&&c1>2000)continue;
 const go=(C,U,O)=>tr(()=>{const m=L[k](f,{...d,z:d.z.map(v=>(v+C)*U),o:d.o.map(v=>v+O)},o);const nd={x:[.3],z:[(7+C)*U],g:['b'],h:['v'],o:[.2+O]};
  const p=k==='clm'?(q=>[q.fit,q.seFit].flat(9))(L.clmPredict(m,{newdata:nd,seFit:true})):L.polrPredict(m,{newdata:nd,type:'probs'}).values.flat();
  const e=tr(()=>{const x=L.emmSummary(L.emmeans(m,f.includes('g')?'g':'x',{at:{z:[(7+C)*U]}})).data;return [...(x.emmean),...x.SE]});const sm=L[k+'Summary'](m);
  const nm=k==='clm'?m.coefNames:sm.rows;const last=k==='clm'?nm.length-1:Object.keys(m.coefficients).length-1;const row=sm.values[last];
  return {ll:m.logLik,code:m.convergence?.code??m.convergence,p,e,z:row[2],nm:nm[last]}});
 const a=go(0,1,0),b=go(c1,u,off);const id=`${k} ${f} ${JSON.stringify(o)} N${N} s${s} c${c1} u${u} off${off}`;tally.n=(tally.n??0)+1;
 if(typeof a==='string'||typeof b==='string'){if(typeof a!==typeof b){bad.push(id+' '+(typeof a==='string'?'base '+a:b).slice(0,70)+(typeof a==='string'?'':' base code '+a.code))}else tally.bothErr=(tally.bothErr??0)+1;continue}
 if(a.code!==b.code){bad.push(id+` code ${a.code}>${b.code} ll ${a.ll-b.ll}`);continue}
 if(a.code!==0&&a.code!==-3){tally.notconv=(tally.notconv??0)+1;continue}
 const w=(x,y)=>x.reduce((m,v,i)=>Number.isNaN(v)&&Number.isNaN(y[i])?m:Math.max(m,Number.isNaN(v-y[i])?Infinity:Math.abs(v-y[i])/(1+Math.abs(v))),0);
 const sep=Math.abs(a.p.at(-1)??0);
 const e=Array.isArray(a.e)&&Array.isArray(b.e)?w(a.e,b.e):typeof a.e===typeof b.e?0:Infinity;const res=[Math.abs(a.ll-b.ll),w(a.p,b.p),e,Number.isNaN(a.z)&&Number.isNaN(b.z)?0:Math.abs(a.z-b.z)/(1+Math.abs(a.z))];if(res.some(v=>!(v<2e-5)))bad.push(id+' ll,p,emm,z '+res.map(v=>v.toExponential(1)).join());else tally.ok=(tally.ok??0)+1}
console.log(process.argv[2],JSON.stringify(tally),bad.length,'bad',Date.now()-t0,'ms');bad.slice(0,30).forEach(v=>console.log('  ',v));
