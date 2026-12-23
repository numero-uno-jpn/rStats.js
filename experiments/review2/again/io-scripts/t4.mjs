import * as R from '../../stage1/lib/rstats.mjs'; import {por,num,s} from './por.mjs';
const f=por({vars:[{name:'X',width:0,miss:'9'+num(0)+'8'+num(99)}],rows:[[-5],[0],[3],[99]]});
let r=R.readPor(f); console.log('LO THRU 0, 99:',JSON.stringify(r.data),JSON.stringify(r.variables[0].userMissing));
const g=por({vars:[{name:'X',width:0,miss:'B'+num(5)+num(7)+'8'+num(99)},{name:'S',width:2,miss:'8'+s(' 9')}],rows:[[6,' 9'],[5,' 1'],[99,' 2']],extra:'D'+num(1)+s('S')+num(1)+s(' 1')+s('yes')});
r=R.readPor(g); console.log(JSON.stringify(r.data),JSON.stringify(r.variables.map(v=>[v.userMissing,v.valueLabels])),JSON.stringify(R.asFactor(r)));
