import {L,gen,tr,F} from './ord-lib.mjs';import {rng} from './rng.mjs';
const UP={logit:v=>F.logit(-v),probit:v=>L.new.pnorm(-v),cloglog:v=>Math.exp(-Math.exp(v)),loglog:v=>-Math.expm1(-Math.exp(-v)),cauchit:v=>v>0?Math.atan(1/v)/Math.PI:.5-Math.atan(v)/Math.PI};F.cauchit=v=>v<0?-Math.atan(1/v)/Math.PI:.5+Math.atan(v)/Math.PI;const T0=Date.now(),cnt={},sh={};const bump=k=>cnt[k]=(cnt[k]??0)+1;const N=L.new;
const inv=A=>{const n=A.length,m=A.map((r,i)=>[...r,...r.map((_,j)=>+(i===j))]);for(let k=0;k<n;k++){let p=k;for(let i=k;i<n;i++)if(Math.abs(m[i][k])>Math.abs(m[p][k]))p=i;[m[k],m[p]]=[m[p],m[k]];const d=m[k][k];m[k]=m[k].map(v=>v/d);for(let i=0;i<n;i++)if(i!==k){const f=m[i][k];m[i]=m[i].map((v,j)=>v-f*m[k][j])}}return m.map(r=>r.slice(n))};
for(let seed=+(process.argv[2]??1);Date.now()-T0<50000;seed++){const R=rng(seed);R.x2=0;const n=R.pick([60,120]),J=R.pick([3,4,5]);const kind=R.pick(['plain','scale','nominal']);const d=gen(R,n,J,kind);const z=d.u.map(v=>v/5-1);const b=d.g.map(v=>+(v==='b'));
 const [loc,Xd]=R.pick([['z',[z]],['z*g',[z,b,z.map((v,i)=>v*b[i])]],['z + I(z^2)',[z,z.map(v=>v*v)]],['g',[b]]]);
 const [sc,Sd]=R.u()<.45?R.pick([['~z',[z]],['~g',[b]],['~z+g',[z,b]]]):[undefined,[]];
 const [nom,Nd]=R.u()<.3?R.pick([['~g',[b]],['~z',[z]]]):[undefined,[]];
 const thr=R.pick(['flexible','equidistant','symmetric','symmetric2']);const link=R.pick(Object.keys(F));const w=R.u()<.4?z.map(()=>R.pick([1,2,3,.5])):z.map(()=>1);
 const oc=thr==='symmetric2'?0:R.pick([0,0,1000,-20,9]);const of=z.map(()=>oc+R.nrm()*R.pick([.4,.4,3]));const useO=R.u()<.4;
 const f='y ~ '+loc+(useO?' + offset(of)':'');const opt={link,threshold:thr,weights:'w',...(sc?{scale:sc}:{}),...(nom?{nominal:nom}:{})};
 const st=R.u()<.2;let m=tr(()=>N.clm(f,{y:d.y,z,g:d.g,of,w},opt));if(typeof m==='string'){bump('err '+m.slice(0,60));continue}
 if(m.convergence.code!==0){bump(`code ${m.convergence.code} off${useO?oc:'-'} ${kind}`);continue}
 if(st){const m2=tr(()=>N.clm(f,{y:d.y,z,g:d.g,of,w},{...opt,start:m.coefficients.filter(v=>!Number.isNaN(v)).map(v=>v+.03*(Math.abs(v)>50?0:1))}));if(typeof m2==='string'){bump('start err '+m2.slice(0,50));if((sh.s=(sh.s??0)+1)<4)console.log(seed,f,JSON.stringify(opt),oc,m2,m.coefficients)}else{if(Math.abs(m2.logLik-m.logLik)>1e-6)bump('start other ll');else bump('start ok')}}
 const a=m.tJac[0].length;const co=m.coefficients,free=co.map((v,i)=>i).filter(i=>!Number.isNaN(co[i]));const y=d.y.map(v=>m.yLevels.indexOf(v));const nA=a*(1+Nd.length);
 const X=Xd,FN=F[link];
 const ll=c=>{let s=0;for(let i=0;i<n;i++){const al=Array.from({length:a},(_,q)=>{let t=c[q];Nd.forEach((q2,k)=>t+=q2[i]*(c[(k+1)*a+q]||0));return t});let e=useO?of[i]-0:0;X.forEach((x,k)=>e+=x[i]*(c[nA+k]||0));let ls=0;Sd.forEach((x,k)=>ls+=x[i]*(c[nA+X.length+k]||0));const sg=Math.exp(ls);const th=j=>j<0?-Infinity:j>=m.tJac.length?Infinity:(m.tJac[j].reduce((t,v,q)=>t+v*al[q],0)-e)/sg;const h=th(y[i]),l=th(y[i]-1);const G=UP[link];const P=FN(l===-Infinity?h:l)>.5||h===Infinity?(l===-Infinity?1:G(l))-(h===Infinity?0:G(h)):FN(h)-(l===-Infinity?0:FN(l));s+=w[i]*Math.log(Math.max(P,1e-300))}return s};
 const k=`${thr} ${sc?'sc':''} ${nom?'nom':''} off${useO?oc:'-'}`;
 const l0=ll(co);if(Math.abs(l0-m.logLik)>1e-6*Math.abs(l0)){bump('LL MISMATCH '+k);if((sh.l=(sh.l??0)+1)<5)console.log('LL',seed,f,JSON.stringify(opt),oc,l0,m.logLik,co,m.coefNames);continue}
 const h=2e-3;const P=free.length;const H=free.map(()=>new Array(P).fill(0));const e=(ii,v)=>{const c=co.slice();ii.forEach((i,q)=>c[i]+=v[q]);return ll(c)};
 const g=free.map(i=>(e([i],[1e-5])-e([i],[-1e-5]))/2e-5);const se=N.clmVcov(m).values;
 const HH=(h)=>free.map((i,p)=>free.map((j,q)=>p===q?-(e([i],[h])-2*l0+e([i],[-h]))/h/h:-(e([i,j],[h,h])-e([i,j],[h,-h])-e([i,j],[-h,h])+e([i,j],[-h,-h]))/4/h/h));
 const H1=HH(4e-3),H2=HH(2e-3);const V=inv(H1.map((r,i)=>r.map((v,j)=>(4*H2[i][j]-v)/3)));
 const sel=se.length===co.length?free:free.map((_,i)=>i);const bad=V.some((r,i)=>!(Math.abs(Math.sqrt(r[i])/Math.sqrt(se[sel[i]][sel[i]])-1)<2e-3));
 const step=V.map(r=>r.reduce((s,v,j)=>s+v*g[j],0));const gd=step.some((v,i)=>Math.abs(v)>1e-4*Math.sqrt(V[i][i]));
 bump((bad?'SE BAD ':'se ok ')+(bad?k+' '+link:''));bump(gd?'NOT STATIONARY '+k:'stat ok');if((bad||gd)&&(sh.b=(sh.b??0)+1)<6)console.log('X',seed,f,JSON.stringify(opt),oc,V.map((r,i)=>[Math.sqrt(r[i]),Math.sqrt(se[sel[i]][sel[i]]),step[i]]));
}
console.log(Object.entries(cnt).sort().map(e=>e.join(': ')).join('\n'));
