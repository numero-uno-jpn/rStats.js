import * as N from '../lib/new.mjs'; import * as O from '../lib/old.mjs'; 
for(const M of [N,O]){M.setSeed(1);let c=[0,0,0,0],z=0;for(let i=0;i<60000;i++){const s=M.sampleInt(4,{size:2,prob:[1,1e-17,3e-17,0]});c[s[1]-0]=(c[s[1]]||0)+1;}console.log(c);
 const t={};for(let i=0;i<60000;i++){const s=M.sampleInt(4,{size:4-1,prob:[.1,.7,1e-9,.2]}).join('');t[s]=(t[s]||0)+1}console.log(t);
 let bad=0;for(let i=0;i<20000;i++){const p=[.1,.2,.3,.1,.3,0,0,0,.1,.7,1/3,1e-12];const s=M.sampleInt(12,{size:9,prob:p});if(s.some(v=>p[v]===0))bad++}console.log('zero drawn',bad);
 try{console.log(M.sampleInt(3,{size:3,prob:[1,0,1]}))}catch(e){console.log(e.message)}}
