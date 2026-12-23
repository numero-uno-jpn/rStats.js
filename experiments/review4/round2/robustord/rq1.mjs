import {rng,solve,combs} from './rng.mjs';
const L={};for(const k of ['new','mid','old'])L[k]=await import(`../lib/${k}.mjs`);
console.warn=()=>{};
const rho=(r,t)=>r*(t-(r<0?1:0));
let cnt={},shown=0;const bump=(k)=>cnt[k]=(cnt[k]??0)+1;
const T0=Date.now();
for(let seed=1;Date.now()-T0<50000;seed++){
 const R=rng(seed);
 const kind=R.pick(['x','x2','xz','f','x2','fx','noint','nointf']);
 const n=R.pick([4,5,6,7,8,9,11]);
 const xr=Array.from({length:n},()=>R.pick([()=>R.int(0,5),()=>R.u()*5])());
 const integer=R.u()<.5;const x0=integer?xr.map(Math.round):xr;
 const z=Array.from({length:n},()=>R.int(0,2));const g=z.map(v=>'abc'[v]);
 const y=Array.from({length:n},(_,i)=>integer?R.int(0,6):x0[i]+R.nrm());
 const w=R.u()<.3?Array.from({length:n},()=>R.int(1,3)):undefined;
 const [o,s,nm]=R.pick([[0,1,'0'],[2010,1,'yr'],[45000,1,'date'],[1.7e12,864e5,'ms'],[2000,.01,'yrs'],[0,1e-6,'small'],[1e6,1e3,'big']]);
 const x=x0.map(v=>o+s*v);const xe=x.map(v=>(v-o)/s);
 const f={x:'y ~ x',x2:'y ~ x + I(x^2)',xz:'y ~ x * z',f:'y ~ g',fx:'y ~ g * x',noint:'y ~ 0 + x',nointf:'y ~ 0 + g + x'}[kind];
 let D;
 if(kind==='x')D=xe.map(v=>[1,v]);if(kind==='x2')D=xe.map(v=>[1,v,v*v]);if(kind==='xz')D=xe.map((v,i)=>[1,v,z[i],v*z[i]]);
 const lv=[...new Set(g)].sort();
 if(kind==='f')D=g.map(a=>lv.map(l=>l===a?1:0));if(kind==='nointf')D=g.map((a,i)=>[...lv.map(l=>l===a?1:0),xe[i]]);
 if(kind==='fx')D=g.map((a,i)=>[...lv.map(l=>l===a?1:0),...lv.map(l=>l===a?xe[i]:0)]);
 if(kind==='noint'){D=x.map(v=>[v/Math.max(...x.map(Math.abs))])}
 const p=D[0].length;if(n<=p||p>5||(n>9&&p>4))continue;
 const taus=R.pick([[.5],[.25],[.1,.5,.8],[.5,.75],[.37]]);
 const W=w??y.map(()=>1);
 const V=[];for(const c of combs(n,p)){const b=solve(c.map(i=>D[i]),c.map(i=>y[i]));if(b)V.push(D.map((r,i)=>y[i]-r.reduce((s,v,j)=>s+v*b[j],0)))}
 if(!V.length)continue;
 for(const method of ['br','fn'])for(const lib of ['new','old']){
  let fit;const data={y,x,z,g,...(w?{w}:{})};
  try{fit=L[lib].rq(f,data,{tau:taus,method,...(w?{weights:'w'}:{})})}catch(e){bump(`${lib} ${method} ERR ${nm} ${kind} ${e.message.slice(0,60)}`);if(lib==='new'&&shown++<8)console.log(seed,f,nm,n,method,e.message,JSON.stringify(data),taus);continue}
  taus.forEach((t,k)=>{const best=Math.min(...V.map(r=>r.reduce((s,v,i)=>s+W[i]*rho(v,t),0)));
   const rk=taus.length>1?fit.residuals[k]:fit.residuals;const got=rk.reduce((s,v,i)=>s+W[i]*rho(v,t),0);const tol=1e-6*(Math.max(...y.map(Math.abs)));
   const rh=taus.length>1?fit.rho[k]:fit.rho;
   if(Math.abs(rh-got)>1e-9*(1+got))bump(lib+' rho mismatch');
   if(got>best+tol||got<best-tol||!Number.isFinite(got)){bump(`${lib} ${method} ABOVE ${nm} ${kind}`);if(lib==='new'&&shown++<8)console.log(seed,f,nm,method,t,got,best,JSON.stringify(data),fit.warnings)}else bump(lib+' ok');
   });
  if(fit.warnings.some(a=>/verified/.test(a)))bump(lib+' uncert '+nm+kind+method);
 }
}
console.log(Object.entries(cnt).sort().map(e=>e.join(': ')).join('\n'));
