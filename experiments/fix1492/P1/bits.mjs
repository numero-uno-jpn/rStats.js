import {data,tr} from './h.mjs';const A=await import('./base.mjs'),B=await import('./v1.mjs');A.setWarningHandler(()=>{});B.setWarningHandler(()=>{});
const J=v=>JSON.stringify(v,(k,x)=>['clmState','clmmState','dataUsage','formulaInfo','coefNames'].includes(k)?undefined:Number.isNaN(x)?'NaN':x);
const num=s=>(s.match(/-?\d+\.?\d*(e[-+]?\d+)?/g)||[]).map(Number);
let n=0,diff=0,skip=0;const cases=[
 ['clm','y ~ x*z + g',{}],['clm','y ~ z*g + offset(o)',{}],['clm','y ~ z + I(z^2)',{link:'probit'}],['clm','y ~ g*h + x',{scale:'~ z'}],['clm','y ~ x',{scale:'~ z*h'}],['clm','y ~ g',{nominal:'~ x*h'}],['clm','y ~ x + z',{nominal:'~ h',threshold:'equidistant'}],['clm','y ~ x+z',{scale:'~ x',nominal:'~ z',link:'cloglog'}],['clm','y ~ x*z',{threshold:'symmetric2',link:'cauchit'}],['clm','y ~ year + x',{}],['clm','y ~ x',{scale:'~ year'}],['clm','y ~ x + offset(o)',{scale:'~ z',weights:'w'}],['clm','y ~ 0 + g',{}],['clm','y ~ x + x2',{}],
 ['polr','y ~ x*z + g',{}],['polr','y ~ z*g + offset(o)',{method:'probit'}],['polr','y ~ year + x',{}],['polr','y ~ z + I(z^2)',{}],
 ['clmm','y ~ x*z + (1|s)',{}],['clmm','y ~ year + g + (1|s)',{}],['clmm','y ~ x + offset(o) + (x|s)',{link:'probit'}]];
for(const [k,f,o] of cases)for(let s=1;s<=(k==='clmm'?3:12);s++)for(const N of [30,100]){if(k==='clmm'&&N===30)continue;const d=data(s+100,N);d.year=d.z.map(v=>2010+Math.floor(v/2));d.w=d.z.map(v=>1+Math.floor(v)%3);d.x2=d.x.map((v,i)=>v+1e-9*(i%3));
 const go=L=>{const m=tr(()=>L[k](f,d,o));if(typeof m==='string')return [m];const nd={x:[.3],z:[4],g:['b'],h:['u'],o:[.1],year:[2015],x2:[.3]};
  return [J(m),J(tr(()=>L[k+'Summary'](m).values)),k==='clmm'?'':J(tr(()=>L[k+'Confint'](m))),J(tr(()=>L[k+'Predict'](m,{newdata:nd,seFit:k==='clm'||undefined}))),k==='clm'?J([tr(()=>L.clmSlice(m,{grid:3})),tr(()=>L.clmConvergence(m))]):'',J(tr(()=>L.emmSummary(L.emmeans(m,f.includes('g')?'g':'x')).data))]};
 const a=go(A),b=go(B);n++;a.forEach((v,i)=>{if(v!==b[i]){diff++;const p=num(v),q=num(b[i]??'');let w=p.length!==q.length?'shape':0;if(w===0)p.forEach((x,j)=>w=Math.max(w,Math.abs(x-q[j])/(1e-8+Math.abs(x))));console.log(k,f,JSON.stringify(o),s,N,i,w, w==='shape'||w>1e-6?v.slice(0,150)+' >> '+b[i].slice(0,150):'')}})}
console.log(n,'fits,',diff,'differing parts');
