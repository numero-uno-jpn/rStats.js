import * as N from '../lib/new.mjs'; import * as O from '../lib/old.mjs'; import {R,Z,A,pick,T,near,mean,shuffle,cov,sd} from './lib.mjs';
let bad={};const B=(k,o)=>{(bad[k]??=[]).push(o)};let c={},t0=Date.now();
const num=r=>r.err?['E',r.err]:[r.statistic,r.pValue,r.estimate,r.value,r.power,r.ncases,...(r.confInt??[])].flat().filter(v=>typeof v==='number');
const cmp=(k,a,b,info,tol=1e-9)=>{c[k]=(c[k]??0)+1;const x=num(a),y=num(b);if((x[0]==='E')!==(y[0]==='E')||x[0]!=='E'&&(x.length!==y.length||x.some((v,i)=>!near(v,y[i],tol)&&Math.abs(v-y[i])>1e-10)))B(k,[x,y,info])};
while(Date.now()-t0<30000){const n=20+Math.floor(R()*30),lv=pick([0,2]),q=v=>lv?Math.round(v*lv):v;const g=A(n,i=>i%2?'a':'b');if(R()<.3)g[0]=g[1]='c';const x=A(n,i=>q((g[i]=='b')+Z())),y=x.map((v,i)=>q(.5*v+(g[i]=='b')*.4+Z()));const miss=v=>v.map(u=>R()<.1?pick([NaN,null,'']):u);const d={g:g.map(v=>R()<.04?null:v),x:miss(x),y:miss(y)};
 const na=v=>v===null||v===''||Number.isNaN(v);const kp=A(n,i=>i).filter(i=>!na(d.g[i])&&!na(d.x[i])&&!na(d.y[i])&&d.g[i]!=='c');const o={levels:['a','b'],direction:'<'};
 const F=(L=N)=>[L.roc('g ~ x',d,o),L.roc('g ~ y',d,o)];const V=()=>[N.roc(d.g,d.x,o),N.roc(d.g,d.y,o)];const C=()=>[N.roc(kp.map(i=>d.g[i]),kp.map(i=>d.x[i]),o),N.roc(kp.map(i=>d.g[i]),kp.map(i=>d.y[i]),o)];
 for(const [nm,opt] of [['boot',{method:'bootstrap',bootN:30}],['bootU',{method:'bootstrap',bootN:30,bootStratified:false}],['pauc',{method:'bootstrap',bootN:30,partialAuc:[1,.7]}],['spec',{method:'specificity',specificity:.8,bootN:30}],['sens',{method:'sensitivity',sensitivity:.8,bootN:30}],['venk',{method:'venkatraman',bootN:20}]]){const run=f=>{N.setSeed(5);return T(()=>N.rocTest(...f(),opt))};const a=run(F),b=run(V),e=run(C);cmp(nm+' F/V',a,b,d);cmp(nm+' F/C',a,e,d)}
 const run=f=>{N.setSeed(5);return T(()=>N.ciAuc(f()[0],{method:'bootstrap',bootN:30,bootStratified:false}))};cmp('ci',run(F),run(V),d);
 cmp('covboot',(N.setSeed(2),T(()=>N.covRoc(...F(),{method:'bootstrap',bootN:30}))),(N.setSeed(2),T(()=>N.covRoc(...C(),{method:'bootstrap',bootN:30}))),d);
 const three=T(()=>N.rocTest(d.g,d.x,d.y,{levels:['a','b'],direction:'<',method:'delong'}));cmp('3arg',three,T(()=>N.rocTest(...C(),{method:'delong'})),d);
 // formula transform and subset of response numeric
 const d2={r:d.g.map(v=>v===null?null:v==='b'?1:v==='a'?0:NaN),x:d.x.map(v=>na(v)?null:Math.exp(v)),y:d.y};cmp('log()',T(()=>N.rocTest(N.roc('r ~ log(x)',d2,{direction:'<'}),N.roc('r ~ y',d2,{direction:'<'}))),T(()=>N.rocTest(...C())),d2,1e-6);
}
console.log(c);for(const k in bad)console.log(k,bad[k].length,JSON.stringify(bad[k].slice(0,2)).slice(0,700));
console.log(T(()=>N.roc('g ~ x',{g:[0,1,0,1],x:[1,2,null,4]},{naRm:false}).auc),T(()=>N.roc('g ~ x',{g:[0,1,0,1],x:[1,2,3,4]},{naRm:false}).auc));
// two curves of different data objects, same response after dropping
const D={g:[0,0,0,0,1,1,1,1,1],x:[1,2,3,4,3,5,6,7,8],y:[2,1,4,3,4,3,6,9,8]};
console.log(N.rocTest(N.roc('g ~ x',D),N.roc(D.g,D.y)).method,N.rocTest(N.roc('g ~ x',{...D,x:[null,...D.x.slice(1)]}),N.roc('g ~ y',D)).method,N.rocTest(N.roc('g ~ x',{g:D.g.slice(1),x:D.x.slice(1)}),N.roc('g ~ y',D)).method);
