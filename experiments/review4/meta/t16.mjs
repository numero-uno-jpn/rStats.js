import {tableMargins,logDensity} from './nch.mts';import {N,O,rng,tr,rel,inv} from './h.mjs';
const R=rng(12);
const li=(m,eta,tau)=>{const n=240,L=9;let mx=-1e300;const e=[];for(let i=0;i<=n;i++){const z=-L+2*L*i/n;const l=logDensity(m,eta+tau*z).ll-z*z/2;e.push(l);if(l>mx)mx=l}let s=0;for(const q of e)s+=Math.exp(q-mx);return mx+Math.log(s*2*L/n/Math.sqrt(2*Math.PI))};
let n=0,bad=0,shown=0,err=0;const t0=Date.now();
while(Date.now()-t0<50000){const k=R.i(4,9);const p2=[.03,.1,.25][R.i(0,2)],mu=[0,-.7,1,2][R.i(0,3)],tt=[.3,1,1.8][R.i(0,2)];const d={ai:[],bi:[],ci:[],di:[]};for(let i=0;i<k;i++){const n1=R.i(15,90),n2=R.i(15,90),th=mu+tt*R.n(),p1=p2*Math.exp(th)/(1-p2+p2*Math.exp(th));let a=0,c=0;for(let j=0;j<n1;j++)a+=R.u()<p1;for(let j=0;j<n2;j++)c+=R.u()<p2;d.ai.push(a);d.bi.push(n1-a);d.ci.push(c);d.di.push(n2-c)}
 const f=tr(()=>N.rmaGlmm({measure:'OR',model:'CM.EL',...d}));if(typeof f==='string'){err++;continue}n++;
 const T=d.ai.map((a,i)=>tableMargins(a,d.bi[i],d.ci[i],d.di[i]));const nl=(b,t2)=>-T.reduce((s,m)=>s+(t2>1e-8?li(m,b,Math.sqrt(t2)):logDensity(m,b).ll),0);
 // profile search
 const g=t=>{let a=f.beta[0]-4,b=f.beta[0]+4;const r=(Math.sqrt(5)-1)/2;for(let i=0;i<34;i++){const c=b-r*(b-a),e=a+r*(b-a);if(nl(c,t)<nl(e,t))b=e;else a=c}return[(a+b)/2,nl((a+b)/2,t)]};
 const here=nl(f.beta[0],f.tau2);
 // hessian at the reported optimum with sound integral
 const h=2e-3,ht=Math.max(1e-3,2e-3*f.tau2);let seR=NaN;if(f.tau2>.02){const F=(i,j)=>nl(f.beta[0]+i*h,f.tau2+j*ht);const hbb=(F(1,0)-2*F(0,0)+F(-1,0))/h/h,htt=(F(0,1)-2*F(0,0)+F(0,-1))/ht/ht,hbt=(F(1,1)-F(1,-1)-F(-1,1)+F(-1,-1))/4/h/ht;seR=Math.sqrt(htt/(hbb*htt-hbt*hbt))}else continue;
 const seBad=!(rel(seR,f.se[0])<.05);const llBad=Math.abs(-here-f['fit.stats'].ll)>1e-3;
 let short=0,opt=null;if(seBad||llBad){for(let i=-6;i<=6;i++){const t=f.tau2*Math.exp(i*.15);const q=g(t);if(!opt||q[1]<opt[1])opt=[q[0],q[1],t]}short=here-opt[1]}
 if(seBad||llBad||short>1e-3){bad++;if(shown++<5)console.log(JSON.stringify({d,beta:f.beta,se:f.se,p:f.pval,tau2:f.tau2,ll:f['fit.stats'].ll,soundLL:-here,soundSE:seR,short,opt,oldSe:O.rmaGlmm({measure:'OR',model:'CM.EL',...d}).se}))}}
console.log(n,bad,'errors',err);
