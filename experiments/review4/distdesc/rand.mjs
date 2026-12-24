import * as N from '../lib/new.mjs'; import * as O from '../lib/old.mjs'; import {rd} from './lib.mjs';
const R=(M,s,f)=>{M.setSeed(s);try{return JSON.stringify(f(M))}catch(e){return 'E:'+e.message}};
const F={};
const cases={
 rf_ncp_vec:M=>M.rf(6,[1,3,Infinity,5,8,2],[4,Infinity,7,3,Infinity,9],{ncp:[1,2]}),rf_ncp_s:M=>M.rf(3,Infinity,7,{ncp:2}),rf_ncp_v:M=>M.rf(3,[Infinity],7,{ncp:2}),rf0:M=>M.rf(3,[0,3,3],7,{ncp:2}),rf0s:M=>M.rf(1,0,7,{ncp:2}),
 rfv:M=>M.rf(4,[2,3],7,{ncp:2}),rfs:M=>M.rf(4,3,7,{ncp:2}),rfsv:M=>M.rf(4,[3,3,3,3],7,{ncp:2}),
 rt_s:M=>M.rt(4,Infinity,{ncp:1}),rt_v:M=>M.rt(4,[Infinity],{ncp:1}),rt5:M=>M.rt(4,5,{ncp:1}),rt5v:M=>M.rt(4,[5],{ncp:[1,1]}),
 rb:M=>M.rbeta(4,2,3,{ncp:1}),rbv:M=>M.rbeta(4,[2,2],3,{ncp:[1]}),rbh:M=>M.rbeta(4,1e308,1e308,{ncp:1}),rbhv:M=>M.rbeta(4,[1e308],1e308,{ncp:1}),rb0:M=>M.rbeta(6,0,0,{ncp:.1}),rb0v:M=>M.rbeta(6,[0],0,{ncp:.1}),
 sm:M=>M.sample(20,{size:10,prob:Array.from({length:20},(_,i)=>i%3)}),smi:M=>M.sampleInt(300,{size:200,prob:Array.from({length:300},(_,i)=>i%3===0?0:1/(i+1))}),
 rnv:M=>M.rnorm(4,{mean:[1,2],sd:Float64Array.from([1,2])}),rnx:M=>M.rnorm(3,{mean:"a"}),rnn:M=>M.rnorm(3,{mean:[1,null]}),rpn:M=>M.rpois(3,[1,null,2]),rpnul:M=>M.rpois(3,null),rgam:M=>M.rgamma(3),rexpnan:M=>M.rexp(2,{rate:NaN}),
 rnb:M=>M.rnbinom(4,[3,4],{mu:[2,1]}),rwe:M=>M.rweibull(3,[1,2],{scale:[1,3]}),e:M=>M.rnorm(3,{mean:[]}),
 rmp:M=>M.rpareto(4,{a:3,b:[2,5]}),};
for(const [k,f] of Object.entries(cases)){const a=R(N,11,f),b=R(O,11,f);console.log(k,a===b?'same':'DIFF',a.slice(0,170),a===b?'':'| '+b.slice(0,170));}
