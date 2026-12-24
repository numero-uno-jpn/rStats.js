// limits of clmConfint against own refits with the coefficient held. node chk.mjs <seed> <ms> [cauchit|all] [plain|any] [only seed]
const LIB=process.env.NEW;const N=await import(LIB); import {setPn,nllg,minim,pathProfile} from "./clmlib.mjs";
N.setWarningHandler(()=>{});setPn(x=>N.pnorm(x));
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const T0=Date.now(),cnt={},ex={},inc=(k,m)=>{cnt[k]=(cnt[k]||0)+1;if(m)(ex[k]??=[]).push(m)};let slow=[0,0],tlib=0;const K=1.920729410347062;
const [,,s0,ms,links="cauchit",kinds="plain",only]=process.argv;
for(let s=+s0;Date.now()-T0<+ms;s++){if(only&&s>+s0)break;const r=rng(s*31+7),pick=a=>a[Math.floor(r()*a.length)],z=()=>Math.sqrt(-2*Math.log(1-r()))*Math.cos(6.283185307*r()),n=[15,25,50,100][s%4],J=r()<.5?3:4;
 const link=links==="all"?pick(["logit","probit","cloglog","loglog","cauchit"]):links,kind=kinds==="plain"?pick(["plain","plain","nominal"]):kinds==="any"?pick(["plain","nominal","scale","scalex","both"]):kinds,nom=/nom|both/.test(kind),sf=/scalex/.test(kind)?"x":/scale|both/.test(kind)?"g":null;
 const hasW=r()<.3,int=r()<.4,d={x:[],g:[],h:[],y:[],w:[]};for(let i=0;i<n;i++){const x=int?Math.round(3*z()):z(),g=+(r()<.5),h=+(r()<.5),l=x*(int?.3:.8)+.6*g+z()*1.3*(sf?Math.exp(.4*g):1);d.x.push(x);d.g.push(g);d.h.push(h);d.y.push("c"+[-1,.2,1.3].slice(0,J-1).filter(t=>l>t).length);d.w.push(Math.ceil(r()*3))}
 const o={link};if(nom)o.nominal="~ h";if(sf)o.scale="~ "+sf;if(hasW)o.weights="w";
 let f;try{f=N.clm("y ~ x + g",d,o)}catch{inc("nofit");continue}
 if(f.convergence.code!==0){inc("code");continue}const L=[...new Set(d.y)].sort(),a=nom?2:1,Jn=L.length;
 const m={y:d.y.map(v=>L.indexOf(v)),J:Jn,N:d.h.map(h=>nom?[1,h]:[1]),X:d.x.map((x,i)=>[x,d.g[i]]),S:d.x.map((_,i)=>sf?[d[sf][i]]:[]),w:hasW?d.w:d.x.map(()=>1),link};
 const A=Object.values(f.alpha),al=[];for(let j=0;j<Jn-1;j++)for(let k=0;k<a;k++)al.push(A[k*(Jn-1)+j]);const psi=[...al,...Object.values(f.beta),...Object.values(f.zeta??{})];if(psi.some(v=>!(Math.abs(v)<30))){inc("big");continue}const nA=al.length,v0=nllg(m,psi);
 if(Math.abs(v0+f.logLik)>1e-6*v0){inc("mismatch");continue}
 const t1=Date.now();let c;try{c=N.clmConfint(f)}catch(e){inc("THROWS",s+" "+e.message);continue}const dt=Date.now()-t1;tlib+=dt;if(dt>slow[0])slow=[dt,s];
 const other=link==="cauchit"||sf;
 const P=(q,b)=>{let best=pathProfile(m,psi,q,b,r,8,2);const tr=st=>{st[q]=b;const g=minim(m,st,q);if(g&&(!best||g.v<best.v))best=g};
  if(other){for(const S of [1,.3,3]){const st=psi.map(()=>0);for(let j=0;j<Jn-1;j++)st[j*a]=j-1;const lb=q>=nA+2?b:b/S;st[q]=lb;const g=minim({...m,link:"logit"},st,q);if(g)tr(g.x.map((v,j)=>j<nA+2?v*S:v))}
  for(let t=0;t<(link==="cauchit"?40:12);t++){const st=psi.map(()=>0),sc=Math.exp(r()*4-1),sl=q<nA+2?q-nA:-1;for(const u of [0,1])if(u!==sl)st[nA+u]=psi[nA+u]*(r()*4-1)+z()*sc;st[q]=b;if(sf&&q!==nA+2)st[nA+2]=z()*3;const i0=Math.floor(r()*n),c0=m.X[i0][0]*st[nA]+m.X[i0][1]*st[nA+1]+z()*sc;const qs=Array.from({length:Jn-1},()=>c0+z()*sc*1.5).sort((x,y)=>x-y);qs.forEach((v,j)=>{st[j*a]=v});tr(st)}}
  return best?(best.v-v0)/K:NaN};
 c.rows.forEach((nm,j)=>[0,1].forEach(sd=>{const lim=c.values[j][sd],hat=psi[nA+j],dir=sd?1:-1,side=sd?"upper":"lower",W=c.warnings.filter(w=>w.includes(` ${nm} `)&&w.includes(side)).join(";"),id=`#${s} n${n} ${kind} ${link} ${nm} ${side} hat ${hat.toPrecision(4)} lim ${lim} ${W}`;
  const T=`${link==="cauchit"?"cauchit":"other"} ${sf?"scale":"plain"} `;
  if(Number.isNaN(lim))return inc(T+"NaN",id);
  if(!Number.isFinite(lim)){const q=[3,10,60].map(u=>P(nA+j,hat+dir*u*(nm.startsWith("sca")?.1:1)));return Math.max(...q)>1.01?inc(T+"INF BUT CROSSES",id+" "+q.map(v=>v.toFixed(3))):inc(T+"inf ok")}
  if(/jumps/.test(W)){const e=1e-4*Math.max(Math.abs(lim-hat),.01),q=[P(nA+j,lim-dir*e),P(nA+j,lim+dir*e)];return q[0]<1.01&&q[1]>.99?inc(T+"jump ok",id+" "+q.map(v=>v.toFixed(6))):inc(T+"JUMP WRONG",id+" "+q.map(v=>v.toFixed(4)))}
  const D=P(nA+j,lim);if(Math.abs(D-1)<.002){const e=P(nA+j,hat+(lim-hat)*.6);return e>1.003?inc(T+"crossed earlier",id+" "+e):inc(T+"ok")}inc(T+(D<1?"NARROW":"WIDE?"),id+" ratio "+D.toFixed(4))}));
 if(only)console.log(c.values,c.warnings);
}
console.log(s0,JSON.stringify(cnt),"lib ms",tlib,"slowest",slow);for(const k in ex)console.log(k+"\n  "+ex[k].slice(0,12).join("\n  "));
