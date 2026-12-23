import * as N from '../lib/new.mjs'; import * as O from '../lib/old.mjs';
// xtabs/qcc/ppoints/misc old-new comparisons
const t=f=>{try{return JSON.stringify(f(),(k,v)=>v===Infinity?'Inf':v===-Infinity?'-Inf':Number.isNaN(v)?'NaN':v)}catch(e){return 'E:'+e.message}};
const cs={
 pp1:M=>M.ppoints([7]),pp2:M=>M.ppoints([7,8]),pp0:M=>M.ppoints([]),ppf:M=>M.ppoints(Float64Array.from([3])),ppNaN:M=>M.ppoints([NaN]),qq1:M=>M.qqnorm([7]),
 xt:M=>M.xtabs('w~a',{a:['x','y','x',null],w:[1,'',3,4]}),xt2:M=>M.xtabs('~a',{a:[1,'',2,1]}),xt3:M=>M.xtabs('~a',{a:['1','','2','1']}),xt4:M=>M.xtabs('~a',{a:[1,'',2,1]},{addNA:true}),
 om:M=>M.naOmit([1,'',2,null]),om2:M=>M.naOmit(['a','',null]),om3:M=>M.naOmit({a:[1,'',3],b:['x','','z']}),cc:M=>M.completeCases({a:[1,'',3],b:['x','','z']}),omt:M=>M.naOmit([true,'',false]),
 cov:M=>M.cor({a:[1,2,3,5],b:[2,'',4,9]},{use:'complete.obs'}),covm:M=>M.cov({rows:['a','b','c'],cols:['x','y'],values:[[1,2],[3,5],[4,4]]}),
 sk:M=>M.skewness([1,2,'',9]),mad:M=>M.meanAD([1,2,9],{center:'med'}),mad2:M=>M.meanAD([1,2,9],{center:2}),rank:M=>M.rank([3,1,NaN,2],{naLast:'k'}),rankb:M=>M.rank([3,1,NaN,2],{naLast:true}),rankk:M=>M.rank([3,1,NaN,2],{naLast:'keep'}),
 d25:M=>[M.qcc(Array.from({length:4},(_,i)=>Array.from({length:25},(_,j)=>(i*7+j*5)%11)),{type:'R'}).limits],
 qsm:M=>M.qsmirnov(.5,[5,7]),psm:M=>M.psmirnov([.3,.5],[5,7],{z:[1,2,3,4,5,6,7,8,9,10,11,11]}),
 pcum:M=>M.paretoChart({a:3,b:'',c:7}),mc:M=>M.medianChart([1,2,3,4,5,6,7],['a','a','a','b','b','b',null]),
 fa:M=>M.scale([[1,2],[3,4],[5,9]],{center:false}),scb:M=>M.scale([[1,2],[3,4],[5,9]],true),tab:M=>M.table([1,2,2,'']),tab2:M=>M.table(['a','b',''],['x','','x']),
 u8:M=>M.pnorm(new Uint8Array([0,1])),f32:M=>M.dpois(new Int32Array([0,1]),2),u8r:M=>Array.from(M.quantile(new Uint8Array([1,2,7]),new Float32Array([.5,.25]))),bigx:M=>M.qnorm(['',.5]),
 dc:M=>M.dchisq([1,null],3,{ncp:null}),
};
for(const [k,f] of Object.entries(cs)){const a=t(()=>f(N)),b=t(()=>f(O));console.log(k,a===b?'same':'DIFF',(a??'undef').slice(0,230),a===b?'':'| '+(b??'undef').slice(0,230))}
