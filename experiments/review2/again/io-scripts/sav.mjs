// minimal SAV writer (from the PSPP system-file format documentation's layout)
export function sav({vars,rows,labelSets=[],info=[]}){
  const parts=[]; const i32=n=>{const b=Buffer.alloc(4);b.writeInt32LE(n);parts.push(b)}; const f64=n=>{const b=Buffer.alloc(8);b.writeDoubleLE(n);parts.push(b)};
  const str=(s,n)=>{const b=Buffer.alloc(n,32);Buffer.from(s,'utf8').copy(b);parts.push(b)};
  const slots=v=>v.width?Math.ceil(v.width/8):1;
  str('$FL2',4);str('@(#) SPSS DATA FILE test',60);i32(2);i32(vars.reduce((a,v)=>a+slots(v),0));i32(0);i32(0);i32(rows.length);f64(100);str('01 Jan 26',9);str('00:00:00',8);str('',64);str('',3);
  for(const v of vars){const fmt=v.width?(1<<16)|(v.width<<8):(v.fmt??((5<<16)|(8<<8)|2));
    i32(2);i32(v.width??0);i32(v.label?1:0);i32(v.nmiss??0);i32(fmt);i32(fmt);str(v.name,8);
    if(v.label){const L=Buffer.byteLength(v.label);i32(L);str(v.label,Math.ceil(L/4)*4)}
    for(const m of v.missing??[]) typeof m==='number'?f64(m):str(m,8);
    for(let k=1;k<slots(v);k++){i32(2);i32(-1);i32(0);i32(0);i32(0);i32(0);str('',8)}}
  for(const s of labelSets){i32(3);i32(s.labels.length);for(const [val,l] of s.labels){typeof val==='number'?f64(val):str(val,8);const L=Buffer.byteLength(l);parts.push(Buffer.from([L]));str(l,Math.ceil((L+1)/8)*8-1)}i32(4);i32(s.vars.length);s.vars.forEach(i32)}
  for(const r of info){i32(7);i32(r.subtype);i32(r.size);i32(r.data.length/r.size);parts.push(r.data)}
  i32(999);i32(0);
  for(const row of rows) row.forEach((x,j)=>{const v=vars[j]; v.width?str(x,slots(v)*8):f64(x)});
  return new Uint8Array(Buffer.concat(parts));
}
