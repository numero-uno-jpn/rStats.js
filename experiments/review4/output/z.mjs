import {N,O,t} from './h.mjs';import {sav} from './sav.mjs';
for(const [n,L] of [['new',N],['old',O]]){
 console.log(n,'F2',t(()=>L.report(L.binomTest(7,10,{alternative:'greater'}))),'|',t(()=>L.report(L.fisherTest([[8,2],[3,9]],{alternative:'greater',confInt:false}))),'|',t(()=>L.report(L.ksTest([1,2,3,4],[2.5,3.5,4.5,5.5],{alternative:'greater'}))));
 const d={y:[3,5,4,8,9,12],age:[20,25,31,40,45,60],log:[9,9,9,9,9,9.5]};
 console.log(n,'F5',JSON.stringify(L.predictionBandData(L.lm('y~log(age)',d),{log:[1,2],age:[30,40]}).layers.band.map(r=>r.x)));
 for(const e of ['CP936','CP949','CP950','CP932'])console.log(n,'F3',e,t(()=>JSON.stringify(L.readSav(sav({vars:[{name:'V1',type:8}],rows:[['abc']],encName:e})).data)),t(()=>JSON.stringify(L.readSav(sav({vars:[{name:'V1',type:8}],rows:[['abc']],encName:e}),{encoding:'gbk'}).data)));}
