import {rng} from './rng.mjs';
const L={};for(const k of ['new','mid','old'])L[k]=await import(`../lib/${k}.mjs`);
console.warn=()=>{};let cnt={},shown=0;const bump=(k,v=1)=>cnt[k]=(cnt[k]??0)+v;const T0=Date.now();
// bounded LS for (a,c): enumerate active sets
const bls=(g,y,w,la,ua,lc,uc,hasC)=>{let best=Infinity,arg;const n=y.length;const S=(a,c)=>{let s=0;for(let i=0;i<n;i++)s+=w[i]*(y[i]-a*g[i]-c)**2;return s};const cl=(v,l,u)=>Math.min(u,Math.max(l,v));
 let sw=0,sg=0,sgg=0,sy=0,sgy=0;for(let i=0;i<n;i++){sw+=w[i];sg+=w[i]*g[i];sgg+=w[i]*g[i]*g[i];sy+=w[i]*y[i];sgy+=w[i]*g[i]*y[i]}
 const t=(a,c)=>{if(!Number.isFinite(a)||!Number.isFinite(c))return;const s=S(a,c);if(s<best){best=s;arg=[a,c]}};
 if(!hasC){t(cl(sgy/sgg,la,ua),0);return[best,arg]}
 const d=sw*sgg-sg*sg;if(d>1e-14*sw*sgg){const a=(sw*sgy-sg*sy)/d,c=(sy-a*sg)/sw;if(a>=la&&a<=ua&&c>=lc&&c<=uc)t(a,c)}
 for(const c of [lc,uc])if(Number.isFinite(c))t(cl((sgy-c*sg)/sgg,la,ua),c);for(const a of [la,ua])if(Number.isFinite(a))t(a,cl((sy-a*sg)/sw,lc,uc));return[best,arg]};
const M={expc:{f:'y ~ a*exp(-b*x)+c',g:(b,x)=>Math.exp(-b*x),c:1,st:{a:4,b:.5,c:1},t:{a:4,b:.5,c:1}},mm:{f:'y ~ a*x/(b+x)',g:(b,x)=>x/(b+x),c:0,st:{a:5,b:1},t:{a:5,b:1}},gau:{f:'y ~ a*exp(-(x-b)^2)+c',g:(b,x)=>Math.exp(-((x-b)**2)),c:1,st:{a:4,b:3,c:1},t:{a:4,b:3,c:1}}};
for(let seed=1;Date.now()-T0<50000;seed++){const R=rng(seed);const mk=R.pick(Object.keys(M)),m=M[mk];const n=R.pick([6,8,12,20,30]);const x=Array.from({length:n},(_,i)=>.3+i*6/n+(R.u()*.3)),sd=R.pick([.3,.8,1.5]);const tr=m.t;
 const ys=R.pick([1,1,1e4,1e-4]);const y=x.map(v=>ys*(tr.a*m.g(tr.b,v)+(m.c?tr.c:0)+sd*R.nrm()));const w=R.u()<.3?x.map(()=>R.int(1,4)):x.map(()=>1);
 const lo={a:-Infinity,b:.05,c:-Infinity},up={a:Infinity,b:mk==='gau'?6:8,c:Infinity};
 for(const p of m.c?['a','b','c']:['a','b'])if(R.u()<.5){if(R.u()<.5)up[p]=m.t[p]*R.pick([.3,.6,.9]);else lo[p]=m.t[p]*R.pick([1.1,1.5,2.5])}
 const st={};for(const p in m.st)st[p]=Math.min(up[p],Math.max(lo[p],m.st[p]));
 const sc=o=>{const r={};for(const p in m.st)r[p]=p==='b'?o[p]:o[p]*ys;return r};const lw=sc(lo),uw=sc(up),s0=sc(st);
 const S=b=>bls(x.map(v=>m.g(b,v)),y,w,lw.a,uw.a,lw.c??0,uw.c??0,m.c)[0];
 let best=Infinity,bb;const NB=1500;const vals=[];for(let i=0;i<=NB;i++){const b=lo.b+(up.b-lo.b)*i/NB;const s=S(b);vals.push(s);if(s<best){best=s;bb=b}}
 {let l=Math.max(lo.b,bb-(up.b-lo.b)/NB),h=Math.min(up.b,bb+(up.b-lo.b)/NB);for(let i=0;i<80;i++){const p=l+(h-l)/3,q=h-(h-l)/3;if(S(p)<S(q))h=q;else l=p}best=Math.min(best,S((l+h)/2))}
 let nloc=0;for(let i=0;i<=NB;i++)if((i===0||vals[i]<vals[i-1])&&(i===NB||vals[i]<vals[i+1]))nloc++;
 const es={};for(const lib of ['new','old']){let fit;try{fit=L[lib].nls(m.f,{x,y,w},{start:s0,algorithm:'port',lower:lw,upper:uw,weights:'w'})}catch(e){es[lib]=1;if(lib==='old'&&!es.new)bump('fixed '+mk);if(lib==='new'){let om='';try{const q=L.old.nls(m.f,{x,y,w},{start:s0,algorithm:'port',lower:lw,upper:uw,weights:'w'});om='OLD OK rel '+(q.deviance-best)/best;bump('REGRESSION '+mk+' '+((q.deviance-best)/best<1e-7))}catch(z){om=z.message}; if(/factor/.test(e.message)&&nloc===1&&(shown<4||/OK/.test(om))&&n<=8){shown++;let q;try{q=L.new.nls(m.f,{x,y,w},{start:s0,algorithm:'port',lower:lw,upper:uw,weights:'w',control:{warnOnly:true}})}catch(z){q={deviance:NaN,m:z.message}};console.log('STEP',seed,mk,om,'best',best,'at b',bb,'got',q.deviance,JSON.stringify(q.coefficients),q.iterations,JSON.stringify({x,y,w,lw,uw,s0}))}};bump(`${lib} ${mk} ERR ${e.message.slice(0,60)}`);if(lib==='new'&&false)console.log('ERR',seed,mk,e.message,'lo',JSON.stringify(lw),'up',JSON.stringify(uw),'nloc',nloc);continue}
  const C=fit.coefficients;const inb=Object.keys(st).every(p=>C[p]>=lw[p]&&C[p]<=uw[p]);if(!inb)bump(lib+' OUT OF BOUNDS');
  const r=(fit.deviance-best)/best;
  if(r<1e-7)bump(`${lib} ${mk} ok`);else if(nloc>1)bump(`${lib} ${mk} other local min`);else{bump(`${lib} ${mk} NOT MIN`);if(lib==='new'&&shown++<12)console.log('NOTMIN',seed,mk,n,'rel',r,C,'best b',bb,'lo',JSON.stringify(lw),'up',JSON.stringify(uw),fit.converged,fit.warnings)}}
}
console.log(Object.entries(cnt).sort().map(e=>e.join(': ')).join('\n'));
