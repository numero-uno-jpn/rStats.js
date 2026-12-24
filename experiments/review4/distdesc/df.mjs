import * as N from '../lib/new.mjs';import * as O from '../lib/old.mjs';
const t=f=>{try{return JSON.stringify(f(),(k,v)=>Number.isNaN(v)?'NaN':ArrayBuffer.isView(v)?Array.from(v):v)}catch(e){return 'E:'+e.message}};
const b='';
const C={fr:M=>M.fromRows([{a:1,g:'x'},{a:b,g:''},{a:3,g:'y'}]),fr0:M=>M.fromRows([{a:1},{a:null},{a:3}]),mg:M=>M.merge({k:[1,b,3],a:[1,2,3]},{k:[1,3,b],b:[7,8,9]},{by:'k'}),mgn:M=>M.merge({k:[1,NaN,3],a:[1,2,3]},{k:[1,3,NaN],b:[7,8,9]},{by:'k'}),
 pl:M=>M.pivotLonger({id:[1,2],a:[3,b],b:[5,6]},{cols:['a','b'],valuesDropNa:true}),pln:M=>M.pivotLonger({id:[1,2],a:[3,NaN],b:[5,6]},{cols:['a','b'],valuesDropNa:true}),pls:M=>M.pivotLonger({id:[1,2],a:['3',b],b:['5','6']},{cols:['a','b'],valuesDropNa:true}),
 pw:M=>M.pivotWider({id:[1,1,2],n:['a','b','a'],v:[1,b,3]},{namesFrom:'n',valuesFrom:'v'}),pwn:M=>M.pivotWider({id:[1,1,2],n:['a','b','a'],v:[1,NaN,3]},{namesFrom:'n',valuesFrom:'v'}),
 br:M=>M.bindRows?.({a:[1,b]},{a:[3]}),ss:M=>M.subset({a:[1,b,3],c:[1,2,3]},r=>r.a>0),ord:M=>M.arrange?.({a:[3,b,1]},'a'),un:M=>M.unique?.([1,b,NaN,null]),ob:M=>M.orderBy?.({a:[3,b,1]},'a'),dup:M=>M.duplicated?.({a:[1,b,b]}),
 den:M=>M.density([1,2,4],{bw:1,weights:[.2,.3,.5],n:4}).y,dend:M=>M.density([1,1,2,2,2,4,4,4,4,4],{bw:1,n:4}).y,wm:M=>[M.weightedMean([1,2,4],[2,3,5]),M.mean([1,1,2,2,2,4,4,4,4,4])],
 tr:M=>M.toRows?.({a:[1,b]}),ft:M=>M.ftable({a:[1,b,2,1],c:['p','q','p','q']},{rowVars:['a']}),am:M=>M.addmargins(M.xtabs('~a+c',{a:[1,b,2,1],c:['p','q','p','q']})),tab:M=>M.table([1,b,2],['a','b','']),
 cr:M=>M.cor({x:[1,2,3],m:['a','b','c']}),cc:M=>M.cov({x:[1,2,3],m:['','','']}),cs:M=>M.completeCases([1,b,3],['a','','c'])};
for(const [k,f] of Object.entries(C)){const a=t(()=>f(N)),o=t(()=>f(O));console.log(k,(a||'-').slice(0,250),a===o?'':'| old '+(o||'-').slice(0,250))}
console.log(Object.keys(N).filter(k=>/rows|frame|arrange|order|mutate|bind|recode|split/i.test(k)).join(' '));
