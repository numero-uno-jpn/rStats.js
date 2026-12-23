import {L,N,js,t,short} from "./common.mjs";
const pad=(b,n,c=32)=>{const o=Buffer.alloc(n,c);Buffer.from(b).copy(o);return o};const i32=(...v)=>{const b=Buffer.alloc(4*v.length);v.forEach((x,i)=>b.writeInt32LE(x,4*i));return b};
function sav(values,code,name){const out=[];const n=values.length;
 const h=[Buffer.from("$FL2"),pad("@(#) SPSS DATA FILE",60),i32(2,2,0,0,n)];const bias=Buffer.alloc(8);bias.writeDoubleLE(100);h.push(bias,pad("01 Jan 20",9),pad("00:00:00",8),pad("",64),Buffer.alloc(3));out.push(...h);
 out.push(i32(2,16,0,0,0x01001005,0x01001005),pad("S",8));out.push(i32(2,-1,0,0,0,0),pad("",8));
 out.push(i32(7,3,4,8,1,0,0,-1,1,1,2,code));if(name)out.push(i32(7,20,1,name.length),Buffer.from(name));out.push(i32(999,0));for(const v of values)out.push(pad(v,16));return new Uint8Array(Buffer.concat(out));}
const sj=Buffer.from([0x93,0xfa,0x96,0x7b,0x8c,0xea]),e=Buffer.from("é","latin1");
const cont={ascii:["abc","de"],utf8jp:["日本語","東京"],utf8lat:["café","déjà"],sjis:[sj,sj],latin:[Buffer.from("café","latin1"),Buffer.from("Müller","latin1")]};
const enc=[[2,null],[3,null],[2,"US-ASCII"],[2,"us-ascii"],[2,"ASCII"],[2,"ANSI_X3.4-1968"],[2,"usascii"],[65001,"ASCII"],[2,"ISO-8859-1"],[2,"UTF-8"],[65001,"UTF-8"],[1252,"windows-1252"],[932,"CP932"],[2,"646"],[2,"ISO646-US"],[2,"ANSI_X3.4-1986"],[2,"csASCII"],[2,"cp367"]];
for(const [k,vals] of Object.entries(cont)){console.log("== "+k);for(const [c,nm] of enc){const f=(m)=>{const r=t(()=>m.readSav(sav(vals,c,nm)));return typeof r==="string"?r:js([r.data?.S,r.encoding,r.warnings])};const a=f(L.new),b=f(L.mid),o=f(L.old);console.log(c,nm,short(a,150),b!==a?"| mid "+short(b,120):"",o!==a?"| old "+short(o,110):"")}}
