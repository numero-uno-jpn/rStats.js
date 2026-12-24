import {rng,Model,sizes} from './own.mjs';
// random problem: kinds list of structs or 'id'
export function problem(seed,structs,{reml,mods,small}={}){const R=rng(seed*7919+13);const K=process.env.BIG?R.int(12,20):R.int(4,small?6:9),J=R.pick([2,3,3,4]);const rows=[];
 const sp=structs.some(s=>s.startsWith('SP')||s==='CAR');
 for(let o=0;o<K;o++)for(let j=0;j<J;j++)if(R.u()<.85)rows.push({o:o+1,a:j+1});
 const k=rows.length;const data={o:rows.map(r=>r.o),a:rows.map(r=>r.a),id:rows.map((_,i)=>1+Math.floor(i/2)),e:rows.map((_,i)=>i+1),all:rows.map(()=>1),h:rows.map(r=>1+(r.o%3)),
  x:rows.map(()=>Math.round(R.u()*100)/10),yy:rows.map(()=>Math.round(R.u()*100)/10),t:rows.map(r=>r.a+Math.round(R.u()*10)/10),z:rows.map(()=>Math.round(R.n()*100)/100),w:rows.map(()=>Math.round(R.n()*100)/100),m:rows.map(()=>Math.round(R.n()*100)/100)};
 const V=rows.map(()=>Math.round(1000*(.02+.2*R.u()**2))/1000);
 const oe=Array.from({length:K+1},()=>R.n()*.5*(R.u()<.7)),je=Array.from({length:(K+1)*8},()=>R.n()*R.pick([.1,.4,.7]));const ls=1+R.u()*4,ph=R.u()*6,amp=R.pick([0,.4,.8]);
 const y=rows.map((r,i)=>Math.round(1000*(.3+oe[r.o]+je[r.o*8+r.a]*[1,.5,1.6,.8][r.a-1]+amp*Math.sin(data.x[i]/ls+ph)*Math.cos(data.yy[i]/ls)+Math.sqrt(V[i])*R.n()))/1000);
 const terms=[],random=[],struct=[];const inn=[];
 const spOuter=R.u()<.6?'all':'h';
 for(const s of structs){ if(s==='id'||s==='o'||s==='e'||s==='h'){random.push(`~ 1 | ${s}`);terms.push({sig:1,g:data[s]});inn.push(['s',terms.length-1]);continue;}
  const add=(f,t)=>{random.push(f);struct.push(s);t.st=s;t.k0=k;terms.push(t);inn.push(['i',terms.length-1]);};
  if(s.startsWith('SP')){const pts=data.x.map((x,i)=>[x,s==='SPLIN'?0:data.yy[i]]);const D=pts.map(p=>pts.map(q=>Math.hypot(p[0]-q[0],p[1]-q[1])));add(s==='SPLIN'?`~ x | ${spOuter}`:`~ x + yy | ${spOuter}`,{inner:rows.map((_,i)=>i),outer:data[spOuter],J:k,D});}
  else if(s==='CAR'){const D=data.t.map(p=>data.t.map(q=>Math.abs(p-q)));add('~ t | o',{inner:rows.map((_,i)=>i),outer:data.o,J:k,D});}
  else if(s==='GEN'){add('~ z | o',{outer:data.o,q:2,Z:data.z.map(z=>[1,z])});}
  else if(s==='GEN3'){random.push('~ z + w | o');struct.push('GEN');terms.push({st:'GEN',k0:k,outer:data.o,q:3,Z:data.z.map((z,i)=>[1,z,data.w[i]])});inn.push(['i',terms.length-1]);}
  else{const lev=[...new Set(data.a)].sort();add('~ a | o',{inner:data.a.map(a=>lev.indexOf(a)),outer:data.o,J:lev.length});}}
 reml??=R.u()<.6;mods??=R.u()<.3;const X=rows.map((_,i)=>mods?[1,data.m[i]]:[1]);
 const model=new Model(y,V,X,terms,reml);const my=y.reduce((a,b)=>a+b)/k,total=Math.max(.02,y.reduce((a,b)=>a+(b-my)**2,0)/k);
 const opts={random,data,method:reml?'REML':'ML',...(struct.length?{struct}:{}),...(mods?{mods:'~ m'}:{})};
 return{R,k,y,V,opts,model,total,terms,data};}
// components of a fit in the order of terms
export function comps(P,f){let s=0,i=0;return P.terms.map(t=>t.sig?{v:[f.sigma2[s++]],r:[]}:(i++===0?{v:f.tau2.slice(),r:f.rho.slice()}:{v:f.gamma2.slice(),r:f.phi.slice()}));}
export function freeComps(P,f){const out=[];let s=0,i=0;P.terms.forEach((t,a)=>{if(t.sig){out.push({g:'sigma2',n:++s,a,k:'v',j:0,fixed:f.fixed.sigma2[s-1]});return;}const[gv,gr]=i++===0?['tau2','rho']:['gamma2','phi'];f[gv].forEach((_,j)=>out.push({g:gv,n:j+1,a,k:'v',j,fixed:f.fixed[gv][j]}));f[gr].forEach((_,j)=>out.push({g:gr,n:j+1,a,k:'r',j,fixed:f.fixed[gr][j]}));});return out.filter(c=>!c.fixed);}
export function fixAt(P,c,x,base){return P.terms.map((t,a)=>{const[nv,nr]=sizes(t);const v=(base?.[a]?.v??Array(nv).fill(null)).slice(),r=(base?.[a]?.r??Array(nr).fill(null)).slice();if(a===c?.a)(c.k==='v'?v:r)[c.j]=x;return{v,r};});}
