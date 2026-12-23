// Writers of small data files for the tests of /io, byte by byte from the public descriptions of the formats: SPSS system
// files (PSPP's notes), SPSS portable files (the published character set), Excel workbooks (ECMA-376) and SAS data sets
// (the layout of the pages as the reader has it). No code of another program.
import { Buffer } from "node:buffer";
import { crc32, deflateRawSync } from "node:zlib";
// SAV writer from PSPP's public description. vars: {name,width(0 num),label,fmt:[type,w,d],missing:[...], range:bool, labels:[[v,l]],long}
export const SYS=Buffer.from("ffffffffffffefff","hex");
export function sav({vars,rows,le=true,comp=0,charset=65001,enc="UTF-8",encode=s=>new TextEncoder().encode(s),info3=true,extra=[],ncases}){
 const parts=[];const i4=v=>{const b=Buffer.alloc(4);le?b.writeInt32LE(v|0):b.writeInt32BE(v|0);return b;};
 const f8=v=>{if(Buffer.isBuffer(v))return v;const b=Buffer.alloc(8);if(v===null){const x=Buffer.from(SYS);return le?x:Buffer.from([...x].reverse());}
  if(v===-Infinity){const x=Buffer.from("feffffffffffefff","hex");return le?x:Buffer.from([...x].reverse());}if(v===Infinity){const x=Buffer.from("ffffffffffffef7f","hex");return le?x:Buffer.from([...x].reverse());}
  le?b.writeDoubleLE(v):b.writeDoubleBE(v);return b;};
 const pad=(s,n)=>{const e=Buffer.from(typeof s==="string"?encode(s):s);const b=Buffer.alloc(n,0x20);e.copy(b,0,0,n);return b;};
 const recs=[];let idx=0;const seg=[];
 for(const v of vars){let ws=[v.width||0];if(v.width>255){const n=Math.ceil(v.width/252);ws=[];for(let k=0;k<n;k++)ws.push(k<n-1?255:v.width-252*(n-1));}
  ws.forEach((w,k)=>{const nm=k?v.name.slice(0,5)+k:v.name;v.idx??=idx+1;const f=v.fmt??(w?[1,w,0]:[5,8,2]);const F=((k?1:f[0])<<16)|((k?w:Math.min(255,f[1]))<<8)|(f[2]??0);
   const m=k?[]:(v.missing??[]);recs.push(i4(2),i4(w),i4(!k&&v.label?1:0),i4(v.range?-m.length:m.length),i4(F),i4(F),pad(nm,8));
   if(!k&&v.label){const e=encode(v.label);recs.push(i4(e.length),pad(v.label,Math.ceil(e.length/4)*4));}
   for(const x of m)recs.push(w?pad(x,8):f8(x));idx++;
   for(let c=1;c<Math.max(1,Math.ceil(w/8));c++){recs.push(i4(2),i4(-1),i4(0),i4(0),i4(0),i4(0),pad("",8));idx++;}});seg.push(ws);}
 for(const v of vars)if(v.labels){recs.push(i4(3),i4(v.labels.length));for(const [x,l] of v.labels){const e=encode(l);recs.push(v.width?pad(x,8):f8(x),Buffer.from([e.length]),pad(l,Math.ceil((e.length+1)/8)*8-1));}recs.push(i4(4),i4(1),i4(v.idx));}
 const info=(sub,size,data)=>{recs.push(i4(7),i4(sub),i4(size),i4(data.length/size),data);};
 if(info3)info(3,4,Buffer.concat([22,0,0,-1,1,1,le?2:1,charset].map(i4)));
 const ln=vars.filter(v=>v.long).map(v=>v.name+"="+v.long).join("\t");if(ln)info(13,1,Buffer.from(encode(ln)));
 const vl=vars.filter(v=>v.width>255).map(v=>v.name+"="+v.width+"\0\t").join("");if(vl)info(14,1,Buffer.from(vl));
 if(enc)info(20,1,Buffer.from(enc)); for(const [s,z,d] of extra)info(s,z,d(i4,encode));
 recs.push(i4(999),i4(0));
 const slots=[];for(const r of rows)r.forEach((x,j)=>{const v=vars[j];if(!v.width)slots.push([x,f8(x)]);else{const e=Buffer.from(encode(x));let at=0;for(const w of seg[j]){const L=Math.min(255,w);const n=Math.ceil(w/8)*8;const b=Buffer.alloc(n,0x20);e.subarray(at,at+Math.min(255,v.width>255?255:w)).copy(b);at+=255;for(let q=0;q<n;q+=8)slots.push([null,b.subarray(q,q+8),1]);}}});
 let data;if(!comp)data=Buffer.concat(slots.map(s=>s[1]));else{const out=[];for(let i=0;i<slots.length;i+=8){const g=slots.slice(i,i+8),c=Buffer.alloc(8),lit=[];g.forEach(([x,b,s],k)=>{if(s){if(b.equals(Buffer.alloc(8,32)))c[k]=254;else{c[k]=253;lit.push(b);}}else if(x===null)c[k]=255;else if(Number.isInteger(x)&&x>=-99&&x<=151&&!Object.is(x,-0))c[k]=x+100;else{c[k]=253;lit.push(b);}});out.push(c,...lit);}data=Buffer.concat(out);}
 const cs=slots.length/Math.max(1,rows.length);
 const head=Buffer.concat([Buffer.from("$FL2"),pad("@(#) SPSS DATA FILE",60),i4(2),i4(rows.length?cs:-1),i4(comp),i4(0),i4(ncases??rows.length),f8(100),Buffer.from("01 Jan 26"),Buffer.from("12:00:00"),pad("",64),Buffer.alloc(3)]);
 return new Uint8Array(Buffer.concat([head,...recs,data]));}
// independent POR writer. Portable character positions as SPSS/PSPP document them (byte = own ASCII char at its position)
const tab = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz .<(+|&[]!$*);^-/~,%_>?`:#@'=\"";
export function b30(x){ if(x===null) return "*."; if(x<0) return "-"+b30(-x); let i=Math.floor(x),f=x-i,s=i.toString(30).toUpperCase(); if(f){s+=".";for(let k=0;k<14&&f;k++){f*=30;const d=Math.floor(f);s+="0123456789ABCDEFGHIJKLMNOPQRST"[d];f-=d;}} return s+"/"; }
export const str=s=>b30(s.length)+s;
export function por(body){
  const tr=new Array(256).fill("0"); for(let i=0;i<tab.length;i++) tr[64+i]=tab[i];
  let s="ASCII SPSS PORT FILE".padEnd(200," ")+tr.join("")+"SPSSPORT"+"A"+str("20260101")+str("120000")+body;
  s+="Z".repeat(80-(s.length%80)); 
  return new TextEncoder().encode(s.match(/.{1,80}/gs).join("\r\n")+"\r\n"); }
export {tab};
const MAG=[0,0,0,0,0,0,0,0,0,0,0,0,0xc2,0xea,0x81,0x60,0xb3,0x14,0x11,0xcf,0xbd,0x92,0x08,0,0x09,0xc7,0x31,0x8c,0x18,0x1f,0x10,0x11];
export function sas({is64=false,le=true,vars,rows,encCode=20,enc=s=>Buffer.from(s),mix=false,rle=false,label="lab",perPage}){
 const P=4096,S=is64?8:4,H=is64?40:24,PS=is64?24:12;const u2=(b,v,o)=>le?b.writeUInt16LE(v,o):b.writeUInt16BE(v,o),u4=(b,v,o)=>le?b.writeUInt32LE(v,o):b.writeUInt32BE(v,o);
 const uS=(b,v,o)=>is64?(le?b.writeBigUInt64LE(BigInt(v),o):b.writeBigUInt64BE(BigInt(v),o)):u4(b,v,o);
 const sig=(b,s,neg)=>{if(!is64)u4(b,s,0);else if(!neg){if(le)b.writeBigUInt64LE(BigInt(s),0);else u4(b,s,0),u4(b,0,4);}else{const v=0xffffffff00000000n|BigInt(s);le?b.writeBigUInt64LE(v,0):b.writeBigUInt64BE(v,0);}};
 let blob=Buffer.alloc(28);const add=s=>{const e=Buffer.from(enc(s));const o=blob.length;if(!e.length)return[0,0,0];blob=Buffer.concat([blob,e,Buffer.alloc((4-e.length%4)%4)]);return[0,o,e.length];};
 const ref=(b,r,o)=>r.forEach((v,i)=>u2(b,v,o+2*i));
 let off=0;const vs=vars.map(v=>{const w=v.char??v.len??8;const q={...v,w,off,n:add(v.name),l:add(v.label??""),f:add(v.fmt??"")};off+=w;return q;});const RL=off;
 const fl=add(label),cp=rle?add("SASYZCRL"):[0,0,0];
 const enc1=(x,v)=>{if(v.char){const b=Buffer.alloc(v.w,32);Buffer.from(enc(x)).copy(b,0,0,v.w);return b;}const b=Buffer.alloc(8);if(x===null)Buffer.from("fffffe0000000000","hex").copy(b);else if(typeof x==="string"){Buffer.from("ffff000000000000","hex").copy(b);b[2]=255-(x.charCodeAt(0)-64);}else b.writeDoubleBE(x);const t=Buffer.from(b.subarray(0,v.w));return le?Buffer.from([...t].reverse()):t;};
 const rb=rows.map(r=>Buffer.concat(r.map((x,j)=>enc1(x,vs[j]))));
 const per=perPage??Math.floor((P-H-8)/RL);
 const row=Buffer.alloc(is64?808:480);sig(row,0xf7f7f7f7);uS(row,RL,is64?40:20);uS(row,rows.length,is64?48:24);uS(row,0,is64?56:28);uS(row,mix?per:0,is64?120:60);ref(row,fl,row.length-130);ref(row,cp,row.length-118);
 const cs=Buffer.alloc(3*S);sig(cs,0xf6f6f6f6);uS(cs,vs.length,S);
 const names=Buffer.alloc((is64?28:20)+8*vs.length);sig(names,0xffffffff,1);vs.forEach((v,i)=>ref(names,v.n,S+8+8*i));
 const st=is64?16:12;const at=Buffer.alloc((is64?28:20)+st*vs.length);sig(at,0xfffffffc,1);vs.forEach((v,i)=>{const o=S+8+st*i;uS(at,v.off,o);u4(at,v.w,o+S);at[o+S+6]=v.char?2:1;});
 const fm=vs.map(v=>{const b=Buffer.alloc(is64?64:52);sig(b,0xfffffbfe,1);const o=is64?24:12;u2(b,v.fw??0,o);u2(b,v.fd??0,o+2);const r=is64?40:28;ref(b,v.f,r+6);ref(b,v.l,r+12);return b;});
 const tx=Buffer.alloc(S+blob.length);blob.copy(tx,S);sig(tx,0xfffffffd,1);u2(tx,tx.length-(4+2*S),S);
 const page=(type,subs,data,nrows)=>{const b=Buffer.alloc(P);u2(b,type,H-8);u2(b,type===0x100?nrows:subs.length+(mix?nrows:0),H-6);u2(b,subs.length,H-4);let end=P;subs.forEach(([s,c,d],i)=>{end-=s.length;end-=end%8;s.copy(b,end);const o=H+i*PS;uS(b,end,o);uS(b,s.length,o+S);b[o+2*S]=c;b[o+2*S+1]=d;});
  if(data){let o=H+subs.length*PS;if(type!==0x100)o+=o%8;if(o+data.length>end)throw Error("page full "+o+" "+data.length+" "+end);data.copy(b,o);}return b;};
 const meta=[tx,row,cs,names,at,...fm].map(s=>[s,0,0]);const pages=[];
 if(mix){pages.push(page(0x200,meta,Buffer.concat(rb),rb.length));}else{pages.push(page(0,meta));if(rle){for(let i=0;i<rb.length;i+=20)pages.push(page(0,rb.slice(i,i+20).map(b=>{const out=[];for(let k=0;k<b.length;){let j=k;while(j<b.length&&b[j]===b[k]&&j-k<17)j++;if(j-k>=3&&(b[k]===0||b[k]===32)){out.push(Buffer.from([(b[k]===0?0xf0:0xe0)|(j-k-2)]));k=j;}else{let e=k+1;while(e<b.length&&e-k<16&&!(b[e]===b[e+1]&&b[e]===b[e+2]))e++;out.push(Buffer.from([0x80|(e-k-1)]),b.subarray(k,e));k=e;}}return[Buffer.concat(out),4,1];})));}
  else for(let i=0;i<rb.length;i+=per)pages.push(page(0x100,[],Buffer.concat(rb.slice(i,i+per)),Math.min(per,rb.length-i)));}
 const HS=is64?8192:1024;const h=Buffer.alloc(HS);Buffer.from(MAG).copy(h);h[32]=is64?0x33:0x22;h[35]=is64?0x33:0x22;h[37]=le?1:0;h[70]=encCode;Buffer.from("DS").copy(h,92);const s=164+(is64?4:0);u4(h,HS,s+32);u4(h,P,s+36);uS(h,pages.length,s+40);
 return new Uint8Array(Buffer.concat([h,...pages]));}
const u=(n,v)=>{const b=Buffer.alloc(n);n===2?b.writeUInt16LE(v):b.writeUInt32LE(v>>>0);return b;};
export function zip(files){let out=[],cd=[],off=0;for(const [n,t] of Object.entries(files)){const d=Buffer.from(t),c=deflateRawSync(d),nm=Buffer.from(n);
 const h=Buffer.concat([u(2,20),u(2,0),u(2,8),u(4,0),u(4,crc32(d)),u(4,c.length),u(4,d.length),u(2,nm.length),u(2,0)]);
 const loc=Buffer.concat([u(4,0x04034b50),h,nm,c]);cd.push(Buffer.concat([u(4,0x02014b50),u(2,20),h,u(2,0),u(2,0),u(2,0),u(4,0),u(4,off),nm]));out.push(loc);off+=loc.length;}
 const c=Buffer.concat(cd);const k=cd.length;return new Uint8Array(Buffer.concat([...out,c,u(4,0x06054b50),u(2,0),u(2,0),u(2,k),u(2,k),u(4,c.length),u(4,off),u(2,0)]));}
const esc=s=>s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
export function book({rows,fmts=[],strings=[],d1904=false,name="S",extraSheet="",files={},rels="",types=""}){ // fmts: custom format codes -> style i+1
 const ns='xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
 return zip({"[Content_Types].xml":`<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>${types}</Types>`,
 "xl/workbook.xml":`<workbook ${ns}><workbookPr${d1904?' date1904="1"':""}/><sheets><sheet name="${esc(name)}" sheetId="1" r:id="rId1"/>${extraSheet}</sheets></workbook>`,
 "xl/_rels/workbook.xml.rels":`<Relationships xmlns="x"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>${rels}</Relationships>`,
 "xl/styles.xml":`<styleSheet ${ns}><numFmts count="${fmts.length}">${fmts.map((f,i)=>`<numFmt numFmtId="${typeof f==="number"?999:164+i}" formatCode="${esc(String(f))}"/>`).join("")}</numFmts><cellStyleXfs><xf numFmtId="14"/></cellStyleXfs><cellXfs><xf numFmtId="0"/>${fmts.map((f,i)=>`<xf numFmtId="${typeof f==="number"?f:164+i}" applyNumberFormat="1"><alignment/></xf>`).join("")}</cellXfs></styleSheet>`,
 "xl/sharedStrings.xml":`<sst ${ns}>${strings.map(s=>`<si>${s}</si>`).join("")}</sst>`,
 "xl/worksheets/sheet1.xml":`<worksheet ${ns}><sheetData>${rows}</sheetData></worksheet>`,...files});}
// The bytes of a string in an encoding of TextDecoder (Node has no such encoder), by reading every byte pair once
const maps={};
export function encode(label,s){ if(!maps[label]){const m=new Map(),d=new TextDecoder(label);for(let a=255;a>=0x80;a--)for(let b=0xfe;b>=0x40;b--){const t=d.decode(new Uint8Array([a,b]));if([...t].length===1&&t!=="\ufffd")m.set(t,[a,b]);}
 for(let a=0;a<256;a++){const t=d.decode(new Uint8Array([a]));if(t.length===1&&t!=="\ufffd")m.set(t,[a]);}maps[label]=m;}
 return Uint8Array.from([...s].flatMap(c=>maps[label].get(c)??[63]));}
