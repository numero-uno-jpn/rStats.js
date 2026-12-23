import * as R from '../../stage1/lib/rstats.mjs'; import {readFileSync} from 'node:fs';
const PA="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz .<(+|&[]!$*);^-/|,%_>`:#@'=\"";
const CP=[];for(let i=0;i<PA.length;i++)CP[64+i]=PA.charCodeAt(i);
const num=n=>{ if(n===null) return '*.'; return (n<0?'-':'')+Math.abs(n).toString(30).toUpperCase()+'/' };
const s=t=>num(t.length)+t;
export function por({vars,rows,extra=''}){
  const table=Array.from({length:256},(_,i)=>CP[i]?String.fromCharCode(CP[i]<128?CP[i]:0x30):'0');
  table[64]='0'; table[126]=' ';
  let body='SPSSPORTA'+s('20260101')+s('000000')+'4'+num(vars.length);
  for(const v of vars){body+='7'+num(v.width)+s(v.name)+num(v.width?1:5)+num(8)+num(v.width?0:2)+num(v.width?1:5)+num(8)+num(v.width?0:2)+(v.miss??'')}
  body+=extra+'F'+rows.map(r=>r.map((x,j)=>vars[j].width?s(x):num(x)).join('')).join('')+'Z'.repeat(20);
  const all=' '.repeat(200)+table.join('')+body;
  const lines=all.match(/.{1,80}/g).map(l=>l.padEnd(80,'Z'));
  return new Uint8Array(Buffer.from(lines.join('\r\n')+'\r\n','latin1'));
}
export {num,s};
