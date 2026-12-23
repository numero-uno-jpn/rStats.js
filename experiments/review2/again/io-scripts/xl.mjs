import {crc32} from 'node:zlib';
export function zip(files){const loc=[],cen=[];let off=0;
for(const [n,t] of Object.entries(files)){const d=Buffer.from(t),nb=Buffer.from(n),c=crc32(d);
const h=Buffer.alloc(30);h.writeUInt32LE(0x04034b50);h.writeUInt16LE(20,4);h.writeUInt32LE(c,14);h.writeUInt32LE(d.length,18);h.writeUInt32LE(d.length,22);h.writeUInt16LE(nb.length,26);
const e=Buffer.alloc(46);e.writeUInt32LE(0x02014b50);e.writeUInt16LE(20,4);e.writeUInt16LE(20,6);e.writeUInt32LE(c,16);e.writeUInt32LE(d.length,20);e.writeUInt32LE(d.length,24);e.writeUInt16LE(nb.length,28);e.writeUInt32LE(off,42);
loc.push(h,nb,d);cen.push(e,nb);off+=30+nb.length+d.length}
const cd=Buffer.concat(cen);const z=Buffer.alloc(22);z.writeUInt32LE(0x06054b50);z.writeUInt16LE(cen.length/2,8);z.writeUInt16LE(cen.length/2,10);z.writeUInt32LE(cd.length,12);z.writeUInt32LE(off,16);
return new Uint8Array(Buffer.concat([...loc,cd,z]))}
export function xlsx(sheet,{shared,styles}={}){const f={
'[Content_Types].xml':'<Types><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
'xl/workbook.xml':'<workbook><sheets><sheet name="S" sheetId="1" r:id="r1"/></sheets></workbook>',
'xl/_rels/workbook.xml.rels':'<Relationships><Relationship Id="r1" Type="x/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
'xl/worksheets/sheet1.xml':`<worksheet><sheetData>${sheet}</sheetData></worksheet>`};
if(shared)f['xl/sharedStrings.xml']=`<sst>${shared}</sst>`; if(styles)f['xl/styles.xml']=styles; return zip(f)}
export const t=(r,s)=>`<c r="${r}" t="inlineStr"><is><t>${s}</t></is></c>`;
export const n=(r,v,s)=>`<c r="${r}"${s?` s="${s}"`:''}><v>${v}</v></c>`;
