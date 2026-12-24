import * as R from '../../stage1/lib/rstats.mjs'; import {xlsx,n,t} from './xl.mjs';
console.log(JSON.stringify(R.excelSheets(xlsx(''))));
console.log(JSON.stringify(R.readDelim('a\tb\n1\tx y\n').data), JSON.stringify(R.readDelim2('a\tb\n1,5\t2\n').data));
// format 115, little endian: byte with label+tags, %td date with a label
const parts=[];const u8=(...a)=>parts.push(Buffer.from(a)),str=(s,n)=>{const b=Buffer.alloc(n);b.write(s);parts.push(b)},i16=v=>{const b=Buffer.alloc(2);b.writeInt16LE(v);parts.push(b)},i32=v=>{const b=Buffer.alloc(4);b.writeInt32LE(v);parts.push(b)};
u8(115,2,1,0);i16(2);i32(3);str('lab',81);str('',18);u8(0xfb,0xfd);str('b',33);str('d',33);i16(0);i16(0);i16(0);str('%8.0g',49);str('%td',49);str('L',33);str('D',33);str('',81);str('',81);u8(0);i32(0);
for(const [a,d] of [[1,0],[101,1],[102,2147483621]]){u8(a);i32(d)}
for(const [name,vals,labs] of [['L',[1,2147483622],['one','refused']],['D',[1],['special']]]){const txt=Buffer.from(labs.join('\0')+'\0');let o=0;const offs=labs.map(l=>{const k=o;o+=l.length+1;return k});const len=8+8*vals.length+txt.length;i32(len);str(name,33);u8(0,0,0);i32(vals.length);i32(txt.length);offs.forEach(i32);vals.forEach(i32);parts.push(txt)}
const r=R.readDta(new Uint8Array(Buffer.concat(parts)));console.log(JSON.stringify(r.data),JSON.stringify(r.variables));console.log(JSON.stringify(R.asFactor(r)));
