import * as R from '../../stage1/lib/rstats.mjs'; import zlib from 'node:zlib'; import {zip} from './xl.mjs';
import {sav} from './sav.mjs';
// inflate via xlsx: deflated parts, random content, all levels / strategies
import {crc32} from 'node:zlib';
function zipd(files,opt){const loc=[],cen=[];let off=0;
for(const [n,t] of Object.entries(files)){const d=Buffer.from(t),nb=Buffer.from(n),c=crc32(d),z=zlib.deflateRawSync(d,opt);
const h=Buffer.alloc(30);h.writeUInt32LE(0x04034b50);h.writeUInt16LE(20,4);h.writeUInt16LE(8,8);h.writeUInt32LE(c,14);h.writeUInt32LE(z.length,18);h.writeUInt32LE(d.length,22);h.writeUInt16LE(nb.length,26);
const e=Buffer.alloc(46);e.writeUInt32LE(0x02014b50);e.writeUInt16LE(20,4);e.writeUInt16LE(20,6);e.writeUInt16LE(8,10);e.writeUInt32LE(c,16);e.writeUInt32LE(z.length,20);e.writeUInt32LE(d.length,24);e.writeUInt16LE(nb.length,28);e.writeUInt32LE(off,42);
loc.push(h,nb,z);cen.push(e,nb);off+=30+nb.length+z.length}
const cd=Buffer.concat(cen);const q=Buffer.alloc(22);q.writeUInt32LE(0x06054b50);q.writeUInt16LE(cen.length/2,8);q.writeUInt16LE(cen.length/2,10);q.writeUInt32LE(cd.length,12);q.writeUInt32LE(off,16);return new Uint8Array(Buffer.concat([...loc,cd,q]))}
let seed=1;const rnd=()=>(seed=(seed*48271)%2147483647)/2147483647;
let bad=0;
for(let k=0;k<150;k++){const n=Math.floor(rnd()*rnd()*4000)+1;const vals=[];for(let i=0;i<n;i++)vals.push(k%3===0?'aaaaaaaaaaaaaaaa':k%3===1?String.fromCharCode(97+Math.floor(rnd()*26)).repeat(1+Math.floor(rnd()*5)):'v'+Math.floor(rnd()*1e9).toString(36));
 const sheet=`<row r="1"><c r="A1" t="inlineStr"><is><t>x</t></is></c></row>`+vals.map((v,i)=>`<row r="${i+2}"><c r="A${i+2}" t="inlineStr"><is><t>${v}</t></is></c></row>`).join('');
 const files={'[Content_Types].xml':'<Types><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>','xl/workbook.xml':'<workbook><sheets><sheet name="S" sheetId="1" r:id="r1"/></sheets></workbook>','xl/_rels/workbook.xml.rels':'<Relationships><Relationship Id="r1" Type="x/worksheet" Target="worksheets/sheet1.xml"/></Relationships>','xl/worksheets/sheet1.xml':`<worksheet><sheetData>${sheet}</sheetData></worksheet>`};
 const opt=[{level:0},{level:1},{level:9},{strategy:zlib.constants.Z_FIXED},{strategy:zlib.constants.Z_HUFFMAN_ONLY},{strategy:zlib.constants.Z_RLE}][k%6];
 try{const r=R.readXlsx(zipd(files,opt));if(JSON.stringify(r.data.x)!==JSON.stringify(vals))bad++}catch(e){bad++;if(bad<3)console.log(e.message)}}
console.log('bad',bad);
