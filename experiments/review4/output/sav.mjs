// minimal uncompressed little-endian SAV writer. vars:{name(short),type:0|width,fmt:[type,w,d],label?,missing?:{count,vals},long?}
export function sav({vars,rows,code=1252,encName,labels=[],longNames,enc=(s)=>Uint8Array.from(s,c=>c.charCodeAt(0)),fileLabel='',extra=[]}){
 const out=[];const b=(u)=>out.push(...u);const i32=(v)=>{const d=new DataView(new ArrayBuffer(4));d.setInt32(0,v,true);b(new Uint8Array(d.buffer))};
 const f8=(v)=>{const d=new DataView(new ArrayBuffer(8));d.setFloat64(0,v,true);return new Uint8Array(d.buffer)};
 const s=(t,n)=>{const e=[...enc(t)];while(e.length<n)e.push(32);b(e.slice(0,n))};
 const slots=vars.map(v=>v.type?Math.ceil(v.type/8):1);
 s('$FL2',4);s('@(#) SPSS DATA FILE test',60);i32(2);i32(slots.reduce((a,c)=>a+c,0));i32(0);i32(0);i32(rows.length);b(f8(100));s('01 Jan 20',9);s('00:00:00',8);s(fileLabel,64);b([0,0,0]);
 const fm=(f)=>((f?.[0]??5)<<16)|((f?.[1]??8)<<8)|(f?.[2]??2);
 vars.forEach((v,k)=>{i32(2);i32(v.type);i32(v.label?1:0);const m=v.missing;i32(m?m.count:0);const f=v.type?((v.fmt?.[0]??1)<<16)|(v.type<<8):fm(v.fmt);i32(f);i32(f);s(v.name,8);
  if(v.label){const e=enc(v.label);i32(e.length);const p=[...e];while(p.length%4)p.push(32);b(p);}
  if(m)for(const x of m.vals){if(typeof x==='number')b(f8(x));else s(x,8);}
  for(let j=1;j<slots[k];j++){i32(2);i32(-1);i32(0);i32(0);i32(0);i32(0);s('',8);}});
 let pos=vars.map((_,k)=>1+slots.slice(0,k).reduce((a,c)=>a+c,0));
 for(const l of labels){i32(3);i32(l.items.length);for(const [v,t] of l.items){if(typeof v==='number')b(f8(v));else s(v,8);const e=[...enc(t)];const len=e.length;const p=[len,...e];while(p.length%8)p.push(32);b(p);}i32(4);i32(1);i32(pos[l.var]);}
 i32(7);i32(3);i32(4);i32(8);[20,0,0,-1,1,1,2,code].forEach(i32);
 i32(7);i32(4);i32(8);i32(3);b(f8(-Number.MAX_VALUE));b(f8(Number.MAX_VALUE));b([0xfe,0xff,0xff,0xff,0xff,0xff,0xef,0xff]);
 const info=(sub,bytes)=>{i32(7);i32(sub);i32(1);i32(bytes.length);b(bytes)};
 if(longNames)info(13,[...enc(longNames)]);if(encName)info(20,[...encName].map(c=>c.charCodeAt(0)));for(const [x,y] of extra)info(x,y);
 i32(999);i32(0);
 for(const r of rows)r.forEach((v,k)=>{if(vars[k].type)s(v,slots[k]*8);else b(f8(v===null?-Number.MAX_VALUE:v))});
 return new Uint8Array(out);}
