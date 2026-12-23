const A=process.argv.slice(2);const lib=await import(A[0]),base=await import('./base.mjs');import {rng,tr} from './h.mjs';
const {tableMargins,logDensity,logIntegratedWide}=(await import('./m1.mjs')).nch;
// oracle: trapezoid own
const LD=(m)=>{const c=new Map();return t=>{const k=Math.round(t*1e9);let v=c.get(k);if(v===undefined)c.set(k,v=logDensity(m,t).ll);return v}};
const li=(m,eta,tau)=>{const n=Math.max(120,Math.ceil(24*tau/.35)),L=12;let s=0;for(let i=0;i<=n;i++){const z=-L+2*L*i/n;s+=Math.exp(logDensity(m,eta+tau*z).ll-z*z/2)}return Math.log(s*2*L/n/Math.sqrt(2*Math.PI))};
const R=rng(+(A[1]??12)),N=+(A[2]??300);let n=0,bits=0,err=0,seBad=0,llBad=0,short=0,inv=0,be=0;let t0=Date.now(),tl=0,tb=0;const ex=[];
for(let q=0;q<N;q++){const k=R.i(4,9),p2=[.03,.1,.25][R.i(0,2)],mu=[0,-.7,1,2][R.i(0,3)],tt=[.3,1,1.8][R.i(0,2)];const d={ai:[],bi:[],ci:[],di:[]},x=[];const mod=q%2;
 for(let i=0;i<k;i++){const n1=R.i(q%5?15:4,90),n2=R.i(q%5?15:4,90);x.push(+R.n().toFixed(2));const th=mu+tt*R.n()+(mod?.5*x[i]:0),p1=p2*Math.exp(th)/(1-p2+p2*Math.exp(th));let a=0,c=0;for(let j=0;j<n1;j++)a+=R.u()<p1;for(let j=0;j<n2;j++)c+=R.u()<p2;d.ai.push(a);d.bi.push(n1-a);d.ci.push(c);d.di.push(n2-c)}
 const F=(l,x)=>tr(()=>l.rmaGlmm({measure:'OR',model:'CM.EL',...d,...(x?{mods:x}:{})}));
 let t=performance.now();const f=F(lib,mod?x:null);tl+=performance.now()-t;t=performance.now();const b=F(base,mod?x:null);tb+=performance.now()-t;
 if(typeof b==='string')be++;if(typeof f==='string'){err++;if(/singular/.test(f)){try{lib.rmaGlmm({measure:'OR',model:'CM.EL',...d,...(mod?{mods:x}:{})})}catch(e){console.log(q,JSON.stringify(d),x.join(),e.stack.split('\n').slice(1,4).join(' '))}};if(typeof b!=='string'||ex.length<4)ex.push(['ERR',q,f,typeof b==='string'?b:'']);continue}n++;
 const same=JSON.stringify(f)===JSON.stringify(b);
 const T=d.ai.map((a,i)=>[a,d.bi[i],d.ci[i],d.di[i],i]).filter(z=>z[0]+z[2]>0&&z[1]+z[3]>0).map(z=>[tableMargins(z[0],z[1],z[2],z[3]),x[z[4]]]);
 const nl=(p)=>{const t2=Math.max(0,p[p.length-1]);return -T.reduce((s,[m,xx])=>{const e=p[0]+(mod?p[1]*xx:0);return s+(t2>0?li(m,e,Math.sqrt(t2)):logDensity(m,e).ll)},0)};
 const par=[...f.beta,f.tau2];const here=nl(par);
 const lb=Math.abs(-here-f['fit.stats'].ll);if(lb>1e-6){llBad++;if(ex.length<9)ex.push(['LL',q,-here,f['fit.stats'].ll,f.tau2])}
 // se by central differences with the oracle
 if(f.tau2>.05||f.tau2===0){const M=f.tau2===0?par.length-1:par.length;const h=par.map(v=>5e-3*Math.max(.2,Math.abs(v)));const H=[];const G=(i,si,j,sj)=>{const z=par.slice();z[i]+=si*h[i];z[j]+=sj*h[j];return nl(z)};
  for(let i=0;i<M;i++){H.push([]);for(let j=0;j<M;j++)H[i].push((G(i,1,j,1)-G(i,1,j,-1)-G(i,-1,j,1)+G(i,-1,j,-1))/(4*h[i]*h[j]))}
  let V=tr(()=>lib.solve?lib.solve(H,H.map((_,i)=>H.map((_,j)=>+(i===j)))):null);const se=V.map?.((r,i)=>Math.sqrt(r[i]))?.slice(0,f.beta.length);
  if(!se?.every?.((s,i)=>Math.abs(s-f.se[i])<.01*s)){seBad++;if(ex.length<9)ex.push(['SE',q,JSON.stringify(se),JSON.stringify(f.se),f.tau2])}}
 // a higher point? random walk from several starts
 let bp=par,bv=here;for(const s0 of [f.tau2*.3+.01,f.tau2*2+.1,8]){let c=[...par.slice(0,-1),s0],v=nl(c),st=c.map(()=>.5);for(let it=0;it<220;it++){const z=c.map((u,i)=>u+st[i]*R.n());z[z.length-1]=Math.abs(z[z.length-1]);const w=nl(z);if(w<v){c=z;v=w;st=st.map(s=>s*1.3)}else st=st.map(s=>s*.93)}if(v<bv){bv=v;bp=c}}
 if(bv<here-1e-4){short++;if(ex.length<9)ex.push(['SHORT',q,here-bv,bp.join(),par.join()])}
 if(mod){const g=F(lib,x.map(z=>z+10));if(typeof g==='string'||Math.abs(g.beta[1]-f.beta[1])>1e-4*f.se[1]||Math.abs(g.se[1]/f.se[1]-1)>1e-4||Math.abs(g.beta[0]+10*g.beta[1]-f.beta[0])>1e-4*f.se[0]){inv++;if(ex.length<9)ex.push(['INV',q,g.beta?.[1],f.beta[1],g.se?.[1],f.se[1]])}}
 if(same)bits++;}
console.log({n,err,be,bits,llBad,seBad,short,inv,tl,tb});ex.forEach(e=>console.log(e.join(' | ')));
