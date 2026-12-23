import * as N from '../lib/new.mjs'; import * as O from '../lib/old.mjs'; import {R,Z,A,pick,T,near} from './lib.mjs';
let bad={};const B=(k,o)=>{(bad[k]??=[]).push(o)};const J=r=>JSON.stringify(r,(k,v)=>k==='dataUsage'?undefined:typeof v==='number'?+v.toPrecision(9):v);
const F=v=>Float64Array.from(v);
for(let k=0;k<150;k++){const n=16,g=A(n,i=>i%2),x=A(n,i=>+(5+g[i]+Z()).toFixed(1)),y=A(n,i=>+(5+.5*x[i]+Z()).toFixed(1)),s=A(n,i=>i>>2);
 const calls={BA:v=>N.blandAltman(v(x),v(y)),BAr:v=>N.blandAltmanRegression(v(x),v(y)),BAp:v=>N.blandAltmanRepeated(v(x),v(y),v(s)),BAc:v=>N.blandAltmanRepeated(v(x),v(y),v(s),{trueValue:'constant',ySubject:v(s)}),tost:v=>N.tTOST(v(x),v(y),{eqb:1,paired:true,glass:'glass2'}),mc:v=>N.mcreg(v(x),v(y),{methodReg:'PaBa',methodCi:'analytical'}),
 roc:v=>N.roc(v(g),v(x)).auc,test:v=>N.rocTest(v(g),v(x),v(y)),ps:v=>N.polyserial(v(x),v(s),{ML:true}),pc:v=>N.polychor(v(s),v(g)),icc:v=>N.ICC([x.slice(0,3),x.slice(3,6),y.slice(0,3)].map(v)),
 ct:v=>N.powerCT({time:v(x),status:v(g),group:A(n,i=>i%4<2?'C':'E')},50,50,.6),epi:v=>N.powerEpi({x1:v(g),x2:v(x),failureFlag:v(s.map(q=>q%2))},100,2),num:v=>N.numDEpi({x1:v(g),x2:v(x)},.8,2)};
 for(const c in calls){const a=J(T(()=>calls[c](v=>v))),b=J(T(()=>calls[c](F)));if(a!==b)B('typed '+c,[a?.slice(0,150),b?.slice(0,150)])}
 const f=s.map(q=>q%2),m=v=>v.map(u=>R()<.1?pick([null,'',NaN]):u),x1=m(g),x2=m(x),ff=m(f),na=v=>v===null||v===''||Number.isNaN(v),kp=A(n,i=>i).filter(i=>!na(x1[i])&&!na(x2[i])&&!na(ff[i]));const h=v=>kp.map(i=>v[i]);
 for(const [nm,fn] of [['powerEpi',p=>N.powerEpi(p,100,2)],['ssizeEpi',p=>N.ssizeEpi(p,.8,2)]]){const a=J(T(()=>fn({x1,x2,failureFlag:ff}))),b=J(T(()=>fn({x1:h(x1),x2:h(x2),failureFlag:h(ff)})));if(a!==b)B(nm,[a,b,x1,x2,ff])}
}
console.log(Object.keys(bad).length);for(const k in bad)console.log(k,bad[k].length,JSON.stringify(bad[k][0]).slice(0,700));
