import * as A from '../lib/new.mjs';import * as O from '../lib/old.mjs';import * as M from '../lib/mid.mjs';import{mk,lls,tric,genx}from'./u.mjs';
const kinds=['unif','grid','ln1','ln2','ln3','exp','t2','ties','two','out','dose','pop','near','date'];const st={};const t0=Date.now();let seed=+process.argv[2]||1;
while(Date.now()-t0<50000){seed++;const R=mk(seed);const kind=R.pick(kinds),n=R.int(8,R.pick([20,60,120]));const x=genx(R,kind,n);const lo=Math.min(...x),hi=Math.max(...x);if(!(hi>lo))continue;const lg=R.u()<.5;const f=v=>lg?Math.log1p(v-lo)*5:Math.sin(3*(v-lo)/(hi-lo))*10;const y=x.map(v=>30+f(v)+R.N());
const span=R.pick([.3,.4,.5,.67,.75,.75,1,1.5]),degree=R.pick([0,1,2,2]),family=R.pick(['gaussian','gaussian','symmetric']);const w=R.u()<.3?x.map(()=>R.pick([0,1,1,2,5])):undefined;const op={span,degree,family,...(w&&{weights:w})};
let a,o,m;try{a=A.loess(x,y,op)}catch(e){try{O.loess(x,y,op);console.log('ERR',seed,kind,e.message)}catch{};continue}
o=O.loess(x,y,op);m=M.loess(x,y,op);const k=kind+' '+(family[0]+(w?'w':''));st[k]??={c:0,d1:0,dm:0,ds:0,db:0,ex:[]};const s=st[k];s.c++;
const r=Math.sqrt(y.reduce((p,v)=>p+(v-30)**2,0)/n);const dd=Math.max(...a.fitted.map((v,i)=>w&&w[i]===0?0:Math.abs(v-o.fitted[i])));const dm=Math.max(...a.fitted.map((v,i)=>w&&w[i]===0?0:Math.abs(v-m.fitted[i])));
if(!(dd<.05)){s.d1++;if(s.ex.length<4)s.ex.push([seed,n,span,degree,+dd.toFixed(3),+dm.toFixed(3)].join('/'))}if(!(dm<.05))s.dm++;if(!(Math.abs(a.s/o.s-1)<.02))s.ds++;
const xs=[...x].sort((p,q)=>p-q);const mid=xs.slice(1).map((v,i)=>(v+xs[i])/2);const pa=A.predictLoess(a,mid).fit,po=O.predictLoess(o,mid).fit;if(pa.some((v,i)=>!(Math.abs(v-po[i])<.05)))s.db++;}
console.log(seed);for(const k of Object.keys(st).sort())console.log(k,JSON.stringify(st[k]));
