import * as N from '../lib/new.mjs';import * as O from '../lib/old.mjs';import {rng,LL,bfgs,pairIdx} from './h.mjs';
const [s0,s1,kind]=[+process.argv[2],+process.argv[3],process.argv[4]||'UN'];
let worst=[],tN=0,tO=0,cnt=0,oldlow=0;
for(let s=s0;s<s1;s++){const R=rng(s*7919+13),J=R.i(2,4),m=R.i(6,16);
 // true G
 const sing=R.u()<.3;const Lr=Array.from({length:J},(_,i)=>Array.from({length:J},(_,j)=>j<=i&&!(sing&&j>0)?R.n()*.5:0));
 const y=[],v=[],inn=[],out=[],x=[];const drop=R.pick([0,.2,.5]);
 for(let o=0;o<m;o++){const e=Array.from({length:J},()=>R.n()),yr=2000+R.i(0,20);const keep=[];for(let j=0;j<J;j++)if(R.u()>=drop)keep.push(j);if(!keep.length)keep.push(R.i(0,J-1));for(const j of keep){const vv=.02+R.u()*.15;y.push(.3+.2*j+Lr[j].reduce((t,l,k)=>t+l*e[k],0)+Math.sqrt(vv)*R.n());v.push(vv);inn.push('ABCD'[j]);out.push('s'+(o+10));x.push(yr)}}
 const k=y.length;const lev=[...new Set(inn)].sort(),Jx=lev.length;if(Jx<2||k<8)continue;
 let V=v;if(R.u()<.4){V=N.vcalc?N.vcalc(v,{cluster:out,obs:inn.map(z=>'ABCD'.indexOf(z)+1),rho:.5}):v;V=V.V??V.vcov??V}
 const modsel=R.i(0,2);const X=y.map((_,i)=>modsel===0?[1]:modsel===1?[1,x[i]]:[1,...lev.slice(1).map(l=>+(inn[i]===l))]);
 const reml=R.u()<.6;const opt={random:'~ inn | out',struct:'UN',data:{inn,out,x},method:reml?'REML':'ML'};if(modsel===1)opt.mods='~ x';if(modsel===2)opt.mods='~ inn';
 let f,g,e1;let t=performance.now();try{f=N.rmaMv(y,V,opt)}catch(e){e1=e.message}tN+=performance.now()-t;t=performance.now();try{g=O.rmaMv(y,V,opt)}catch(e){g=undefined}tO+=performance.now()-t;
 cnt++;const Vm=Array.isArray(V[0])?V:v.map((a,i)=>v.map((_,j)=>i===j?a:0));const ii=inn.map(z=>lev.indexOf(z));const Xc=X.map(r=>modsel===1?[1,r[1]-2010]:r);
 const mk=G=>Vm.map((r,a)=>r.map((c,b)=>c+(out[a]===out[b]?G[ii[a]][ii[b]]:0)));
 const together=new Set();for(let a=0;a<k;a++)for(let b=0;b<a;b++)if(out[a]===out[b]&&ii[a]!==ii[b])together.add(pairIdx(Jx,ii[a],ii[b]));
 const all=together.size===Jx*(Jx-1)/2;
 const Gof=(t,r)=>t.map((a,i)=>t.map((b,j)=>Math.sqrt(a*b)*(i===j?1:r[pairIdx(Jx,i,j)])));
 if(!f){console.log(s,'ERR',e1,'old',g&&g['fit.stats'][opt.method].ll,'J',Jx,'k',k);continue}
 const mine=LL(y,mk(Gof(f.tau2,f.rho)),Xc,reml),rep=f['fit.stats'][opt.method].ll;
 const adj=mine.ll-rep;
 const bd=modsel===1?[mine.beta[0]-2010*mine.beta[1],mine.beta[1]]:mine.beta;const db=Math.max(...f.beta.map((b,i)=>Math.abs(b-bd[i])/(f.se[i]+1e-9)),...f.se.map((q,i)=>modsel===1&&i===0?0:Math.abs(q/Math.sqrt(mine.vb[i][i])-1)));
 // free max over PSD G (incl unidentified pairs free, when all together)
 const low=[];for(let i=0;i<Jx;i++)for(let j=0;j<=i;j++)low.push([i,j]);
 const GG=w=>{const L=lev.map(()=>lev.map(()=>0));low.forEach(([i,j],c)=>L[i][j]=w[c]);return L.map(a=>L.map(b=>a.reduce((s,q,i)=>s+q*b[i],0)))};
 let best=-Infinity,bG;for(let st=0;st<5;st++){const w0=low.map(([i,j])=>st===0?(i===j?.3:0):R.n()*.4);const r=bfgs(w=>-LL(y,mk(GG(w)),Xc,reml).ll,w0,120);if(-r.f>best){best=-r.f;bG=GG(r.x)}}
 const oll=g?g['fit.stats'][opt.method].ll:NaN;if(rep>oll+1e-6)oldlow++;
 if(Math.abs(adj)>1e-7||db>1e-5||best-mine.ll>1e-6||oll>rep+1e-6)console.log(s,'J',Jx,'k',k,opt.method,'mod',modsel,all?'':'SOMEPAIRMISSING','adj',adj.toExponential(1),'db',db.toExponential(1),'gap',(best-mine.ll).toExponential(2),'old-new',(oll-rep).toExponential(1),f.tau2.map(z=>z.toFixed(3))+'',f.rho.map(z=>z.toFixed(3))+'');
}
console.log({cnt,oldlow,tN,tO});
