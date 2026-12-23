import * as R from '../../stage1/lib/rstats.mjs'; import {xlsx} from './xl.mjs'; import {sav} from './sav.mjs';
const c=v=>`<c t="inlineStr"><is><t>${v}</t></is></c>`, m=v=>`<c><v>${v}</v></c>`;
const b=xlsx(`<row>${c('x')}</row><row>${m(1)}</row><row>${m(2)}</row><row>${m(3)}</row>`);
console.log(JSON.stringify(R.readXlsx(b).data), R.readXlsx(b).nrow);
const s=sav({vars:[{name:'T',fmt:(21<<16)|(11<<8)|2}],rows:[[59.9999999]]});
console.log(JSON.stringify(R.readSav(s,{dates:'iso'}).data));
