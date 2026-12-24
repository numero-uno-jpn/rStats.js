import * as N from '../lib/new.mjs'; import * as O from '../lib/old.mjs'; import {T} from './lib.mjs';
const g=['a','b','','a','b','a','b','a','b'],x=[1,2,3,2,4,1,3,3,5];
for(const [n,L] of [['new',N],['old',O]]){const f=r=>r.err??[r.levels,r.auc,r.controls.length,r.cases.length,r.warnings];
 console.log(n,'formula',f(T(()=>L.roc('g ~ x',{g,x}))));console.log(n,'vector',f(T(()=>L.roc(g,x))));console.log(n,'null',f(T(()=>L.roc(g.map(v=>v||null),x))),f(T(()=>L.roc('g ~ x',{g:g.map(v=>v||null),x}))));
 console.log(n,'levels',f(T(()=>L.roc(g,x,{levels:['a','b']}))));
 console.log(n,'numeric g',f(T(()=>L.roc([0,1,'',0,1,0,1,0,1],x))),f(T(()=>L.roc('g ~ x',{g:[0,1,'',0,1,0,1,0,1],x}))));}
