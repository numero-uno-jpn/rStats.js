import * as R from '../../stage1/lib/rstats.mjs'; import {xpt,member} from './xpt.mjs';
const run=(f)=>{try{const r=R.readXpt(f);console.log(r.nrow,JSON.stringify(r.data),r.warnings.join('|'))}catch(e){console.log('ERR',e.message)}};
run(xpt(member('A',[{name:'x'}],[[1],[2]])));
run(xpt(member('A',[{name:'x'}],[[1],[2]]),member('B',[{name:'y'}],[[3]])));
run(xpt(member('A',[{name:'s',len:8}],[['a'],['b']]),member('B',[{name:'y'}],[[3]])));
