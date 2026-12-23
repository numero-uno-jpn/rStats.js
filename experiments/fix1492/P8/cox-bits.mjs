// ordinary data: coxph, its consumers and frailty give the same bits as before; exact aliases stay NaN
import {N,O,rng,data} from './h.mjs';
const S=x=>JSON.stringify(x,(k,v)=>/dataUsage/.test(k)?undefined:typeof v==='number'&&!Number.isFinite(v)?String(v):v);let n=0,bad={},basis=0;
const T=f=>{try{return S(f())}catch(e){return e.message}};
for(let s=1;s<=100;s++){const r=rng(s),d=data(r,20+Math.floor(r()*80),{ties:s%2===0});d.x=d.x.map(v=>v*[1,10,0.1][s%3]+[0,50,1][s%3]);d.x2=d.x.map(v=>2*v-7);d.k=d.x.map(()=>3);
 for(const f of ['x+z','x*z','x+g+strata(s)','x+I(x^2)','x*g','x+x2+z','x+k+z','x+z+cluster(id)','g*z+x'])for(const y of ['Surv(time,status)','Surv(start,time,status)'])for(const w of [undefined,'wf']){n++;
  const go=L=>{const c=L.coxph(y+'~'+f,d,w?{weights:w}:{});if(L===N&&c.coxZphData?.basis)basis++;const nc={...c};return [nc,T(()=>L.coxZph(c)),T(()=>L.coxphResiduals(c,{type:'dfbetas'})),T(()=>L.coxphResiduals(c,{type:'schoenfeld'})),T(()=>L.survfitCoxph(c)),T(()=>L.emmSummary(L.emmeans(c,'x')))]};
  if(T(()=>go(N))!==T(()=>go(O)))(bad[f+' '+y.slice(5,6)]??=[]).push(s)}}
console.log(n,'fits; in the basis',basis,JSON.stringify(bad));
