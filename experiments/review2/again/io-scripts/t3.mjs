import * as R from '../../stage1/lib/rstats.mjs'; import {sav} from './sav.mjs';
const f=sav({vars:[{name:'S',width:2,nmiss:1,missing:[' 9']}],rows:[[' 1'],[' 2'],[' 9']],labelSets:[{vars:[1],labels:[[' 1','yes'],[' 2','no']]}]});
let r=R.readSav(f); console.log(JSON.stringify(r.data),JSON.stringify(r.variables[0]));
console.log(JSON.stringify(R.asFactor(r)));
// long string (width 10) labels: file order 10, 2, b
const u32=n=>{const b=Buffer.alloc(4);b.writeUInt32LE(n);return b}; const p=s=>Buffer.concat([u32(Buffer.byteLength(s)),Buffer.from(s)]);
const d=Buffer.concat([p('L'),u32(10),u32(3),p('b         '),p('bee'),p('10        '),p('ten'),p('2         '),p('two')]);
const g=sav({vars:[{name:'L',width:10}],rows:[['2'],['b'],['10']],info:[{subtype:21,size:1,data:d}]});
r=R.readSav(g); console.log(JSON.stringify(r.variables[0].valueLabels)); console.log(JSON.stringify(R.asFactor(r,{levels:'labels'}).levels));
// date column with value label and user missing
const day=(12219379200+86400*100);
const h=sav({vars:[{name:'D',fmt:(20<<16)|(11<<8),nmiss:1,missing:[day]}],rows:[[day],[day+86400]],labelSets:[{vars:[1],labels:[[day+86400,'special']]}]});
r=R.readSav(h,{userNa:true}); console.log(JSON.stringify(r.data),JSON.stringify(r.variables[0]),JSON.stringify(R.asFactor(r)));
