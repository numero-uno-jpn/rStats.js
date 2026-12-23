import {rng,solve,combs} from './rng.mjs';
const L={};for(const k of ['new','old'])L[k]=await import(`../lib/${k}.mjs`);
console.warn=()=>{};
const rho=(r,t)=>r*(t-(r<0?1:0));
let cnt={},shown=0;const bump=(k)=>cnt[k]=(cnt[k]??0)+1;
const T0=Date.now();
const loss=(D,y,b,t)=>y.reduce((s,v,i)=>s+rho(v-D[i].reduce((a,c,j)=>a+c*b[j],0),t),0);
// limits by lower hull of the vertices
function hull(D,y,j,t,est,crit){
 const n=y.length,p=D[0].length;const pts=[];
 for(const c of combs(n,p)){const b=solve(c.map(i=>D[i]),c.map(i=>y[i]));if(b)pts.push([b[j],loss(D,y,b,t)])}
 pts.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const h=[];
 for(const q of pts){if(h.length&&Math.abs(q[0]-h[h.length-1][0])<1e-10*(1+Math.abs(q[0]))){if(q[1]<h[h.length-1][1]-1e-12)h.pop();else continue}
  while(h.length>1){const [a,b]=h.slice(-2);if((b[1]-a[1])*(q[0]-a[0])>=(q[1]-a[1])*(b[0]-a[0])-1e-10)h.pop();else break}h.push(q)}
 // residual x_j on others
 const O=D.map(r=>r.filter((_,k)=>k!==j)),xj=D.map(r=>r[j]);const q=p-1;
 const A=Array.from({length:q},(_,a)=>Array.from({length:q},(_,b)=>O.reduce((s,r)=>s+r[a]*r[b],0)));
 const g=q?solve(A,O[0].map((_,a)=>O.reduce((s,r,i)=>s+r[a]*xj[i],0))):[];
 const sc=Math.sqrt(t*(1-t)*O.reduce((s,r,i)=>s+(xj[i]-r.reduce((a,c,k)=>a+c*g[k],0))**2,0));
 // end slopes: min_g rho(∓xj - O g)
 const end=(sg)=>{let m=Infinity;if(!q)return loss(xj.map(()=>[0]),xj.map(v=>-sg*v),[0],t);for(const c of combs(n,q)){const b=solve(c.map(i=>O[i]),c.map(i=>-sg*xj[i]));if(b)m=Math.min(m,loss(O,xj.map(v=>-sg*v),b,t))}return m};
 const lim=(dir)=>{ // walk from est
  const H=dir>0?h:h.slice().reverse();const rest=H.filter(v=>dir*(v[0]-est)>1e-9*(1+Math.abs(est)));const C=crit*sc;
  const lossE=Math.min(...h.map(v=>v[1]));let prev=[est,lossE];const seg=[];for(const v of rest){seg.push([Math.abs(v[0]-prev[0]),(v[1]-prev[1])/Math.abs(v[0]-prev[0]),prev[0],v[0]]);prev=v}
  seg.push([Infinity,end(dir),prev[0],null]);
  for(let i=0;i<seg.length;i++)if(seg[i][1]>=C*(1-1e-12)){if(i===0)return est;const a=seg[i-1];return a[2]+(a[3]-a[2])*(C-a[1])/(seg[i][1]-a[1])}
  return dir*Infinity};
 return[lim(-1),lim(1)]}
const only=process.argv[2]?+process.argv[2]:0;
for(let seed=only||1;Date.now()-T0<50000;seed++){
 const R=rng(seed);const kind=R.pick(['x','x','x2','f','xg']);const n=R.pick([7,8,9,10,12]);const tie=R.pick(['none','x','xy']);
 const x0=Array.from({length:n},()=>tie==='none'?R.u()*5:R.int(0,4)/2);const g=Array.from({length:n},()=>R.pick(['a','b']));
 const y=x0.map(v=>tie==='xy'?R.int(0,6):v+R.nrm());
 if(new Set(g).size<2)continue;
 const [o,s,nm]=R.pick([[0,1,'0'],[2010,1,'yr'],[45000,1,'date'],[1.7e12,864e5,'ms']]);const x=x0.map(v=>o+s*v);const xe=x.map(v=>(v-o)/s);
 const f={x:'y ~ x',x2:'y ~ x + I(x^2)',f:'y ~ g',xg:'y ~ x + g'}[kind];const b=g.map(v=>v==='b'?1:0);
 const D={x:xe.map(v=>[1,v]),x2:xe.map(v=>[1,v,v*v]),f:b.map(v=>[1,v]),xg:xe.map((v,i)=>[1,v,b[i]])}[kind];const p=D[0].length;
 const t=R.pick([.5,.25,.3,.7]),level=R.pick([.9,.8,.6]);
 // tied solution? compute limits for non-intercept coefs that survive origin: x (kind x,xg), x2 top, g
 const js={x:[1],x2:[2],f:[0,1],xg:[1,2]}[kind];
 const res={};
 for(const lib of ['new','old']){const data={y,x,g};let fit,sm;
  try{fit=L[lib].rq(f,data,{tau:t});sm=L[lib].rqSummary(fit,{se:'rank',level})}catch(e){bump(`${lib} ERR ${tie} ${nm} ${e.message.slice(0,50)}`);if(lib==='new'&&shown++<10)console.log(seed,f,nm,t,level,e.message,JSON.stringify(data));continue}
  const ct=(Array.isArray(sm.coefficients)?sm.coefficients:Object.values(sm.coefficients));
  if(only)console.log(lib,sm,fit.rho);
  const cs=ct.map?ct:[];const crit=L[lib].qt((1+level)/2,n-p);
  if(!Number.isFinite(cs[1]?.lower)&&cs[1]?.lower===undefined){console.log(JSON.stringify(sm).slice(0,500));process.exit()}
  for(const j of js){const sc=j===2&&kind==='x2'?s*s:(kind==='f'||(kind==='xg'&&j===2))?1:s;
   const est=cs[j].estimate*sc;const H=hull(D,y,j,t,est,crit);
   const got=[cs[j].lower*sc,cs[j].upper*sc];const ok=got.every((v,k)=>v===H[k]||Math.abs(v-H[k])<1e-5*(1+Math.abs(H[k])));
   bump(`${lib} ${tie} ${nm} ${kind}${j} ${ok?'ok':'DIFF'}`);if(!ok&&lib==='new'&&shown++<12)console.log(seed,tie,f,nm,'j',j,'t',t,level,'est',est,'got',got,'hull',H,JSON.stringify({y,x0,g}))}
 }
 if(only)break;
}
console.log(Object.entries(cnt).sort().map(e=>e.join(': ')).join('\n'));
