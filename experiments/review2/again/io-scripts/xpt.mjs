const rec=s=>Buffer.from(s.padEnd(80,' '),'latin1');
const H=(n,t='0'.repeat(30))=>rec(`HEADER RECORD*******${n.padEnd(8)}HEADER RECORD!!!!!!!${t}`);
export function ibm(v){const b=Buffer.alloc(8);if(v===0)return b;let s=v<0?128:0,x=Math.abs(v),e=64;while(x>=1){x/=16;e++}while(x<1/16){x*=16;e--}b[0]=s|e;for(let i=1;i<8;i++){x*=256;b[i]=Math.floor(x);x-=b[i]}return b}
export function member(name,vars,rows){
 const ns=Buffer.alloc(Math.ceil(vars.length*140/80)*80,' ');let pos=0;
 vars.forEach((v,i)=>{const d=Buffer.alloc(140);d.writeUInt16BE(v.len?2:1,0);d.writeUInt16BE(v.len??8,4);d.writeUInt16BE(i+1,6);d.fill(' ',8,64);d.write(v.name,8);d.write(v.fmt??'',56);d.fill(' ',72,80);d.writeUInt32BE(pos,84);pos+=v.len??8;d.copy(ns,i*140)});
 let data=Buffer.concat(rows.map(r=>Buffer.concat(r.map((x,j)=>vars[j].len?Buffer.from(x.padEnd(vars[j].len,' ')):ibm(x)))));
 data=Buffer.concat([data,Buffer.alloc((80-data.length%80)%80,' ')]);
 return Buffer.concat([H('MEMBER','000000000000000001600000000140'),H('DSCRPTR'),rec('SAS     '+name.padEnd(8)+'SASDATA 9.4     X64     '),rec('01JAN26:00:00:00'),H('NAMESTR','000000'+String(vars.length).padStart(4,'0')+'0'.repeat(20)),ns,H('OBS'),data])}
export const xpt=(...m)=>new Uint8Array(Buffer.concat([H('LIBRARY'),rec('SAS     SAS     SASLIB  9.4     X64'),rec('01JAN26:00:00:00'),...m]));
