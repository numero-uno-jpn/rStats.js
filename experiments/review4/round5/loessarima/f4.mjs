import * as A from '../lib/new.mjs';import * as O from '../lib/old.mjs';import * as M from '../lib/mid.mjs';import{mk,lls,tric}from'./u.mjs';
const t0=Date.now();let seed=+process.argv[2]||1;const out=[],o2=[];const T={};
while(Date.now()-t0<50000){seed++;const R=mk(seed);const n=R.int(10,60),L=R.int(4,10),dl=R.int(2,6),jit=10**-dl;const shape=R.pick(['lev','levsome','dose']);const D=[0,.5,1,2,4,8,16,32];
const nom=Array.from({length:n},()=>shape==='dose'?R.pick(D):R.int(1,L));const x=nom.map(v=>+(v*(shape==='dose'?1+jit*R.N():1)+(shape==='lev'||shape!=='dose'&&R.u()<.3?jit*R.N():0)).toFixed(8));const y=nom.map(v=>30+5*Math.sin(v/2)+R.N());
const span=R.pick([.3,.4,.5,.6,.75,.75,1]),degree=R.pick([1,2]);let f;try{f=[A,M,O].map(Z=>Z.loess(x,y,{span,degree}))}catch{continue}
const one=x.map(()=>1);const key=shape+' 1e-'+dl;T[key]??={n:0,fitN:0,fitM:0,fitO:0,fNew:0,nomN:0,nomM:0,nomO:0,nNew:0};const t=T[key];t.n++;
const go=(pts,p,a,arr)=>{const ex=pts.map(v=>lls(x,y,tric(x,v,span,one),v,degree));const w=[0,0,0];p.forEach((q,k)=>q.forEach((v,i)=>{if(ex[i].g<5)w[k]=Math.max(w[k],Math.abs(v-ex[i].v))}));if(w[0]>3)t[a+'N']++;if(w[1]>3)t[a+'M']++;if(w[2]>3)t[a+'O']++;if(w[0]>2&&w[2]<1){t[a==='fit'?'fNew':'nNew']++;arr.push([w[0],seed,shape,dl,n,span,degree,w[1],w[2]])}};
go(x,f.map(q=>q.fitted),'fit',out);const N=[...new Set(nom)].filter(v=>v>=Math.min(...x)&&v<=Math.max(...x));go(N,[A,M,O].map((Z,i)=>Z.predictLoess(f[i],N).fit),'nom',o2)}
for(const o of[out,o2]){o.sort((a,b)=>b[0]-a[0]);o.slice(0,12).forEach(r=>console.log(r.map(v=>typeof v==='number'?+v.toPrecision(5):v).join(' ')));console.log('--')}console.log(seed);console.table(T);
