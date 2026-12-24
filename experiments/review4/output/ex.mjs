import {N,O} from './h.mjs'; import fs from 'fs'; import path from 'path';
const files=[];(function w(d){for(const f of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,f.name);f.isDirectory()?w(p):p.endsWith('.ts')&&files.push(p)}})('../lib/src');
const out=[];
for(const f of files){const s=fs.readFileSync(f,'utf8');for(const m of s.matchAll(/```ts\n([\s\S]*?)```/g)){const code=m[1].split('\n').map(l=>l.replace(/^\s*\* ?/,'')).join('\n');out.push({f:path.relative('../lib/src',f),code});}}
export {out};
function run(L,code){const caps=[];let c=code.replace(/^import .*$/gm,'').replace(/\bas (const|number|string|unknown)\b/g,'');
 // capture consts & bare expression lines
 const names=[...c.matchAll(/^(?:const|let) (\w+)(?::[^=]+)? =/gm)].map(x=>x[1]);
 c=c.replace(/^(?:const|let) (\w+)(?::[^=]+)? =/gm,'var $1 =').replace(/^const \{/gm,'var {');
 c=c.replace(/^([a-zA-Z]\w*\([^\n]*\));?(\s*\/\/.*)?$/gm,(l,e)=>`__c(${e});`);
 const keys=Object.keys(L).filter(k=>/^[A-Za-z_$][\w$]*$/.test(k)&&!names.includes(k));
 const fn=new Function('L','__c','console',`const {${keys.join(',')}}=L; ${c}\n;${names.map(n=>`__c(${n});`).join('')}`);
 fn(L,v=>caps.push(v),{log(){}} );return caps;}
if(process.argv[2]==='run'){
let ok=0,bad=0;const seen=new Set();const buf=[];
for(const {f,code} of out){let a,b;try{a=run(N,code)}catch(e){bad++;buf.push('#ERR '+f+' '+e.message.slice(0,150));continue}try{b=run(O,code)}catch{b=[]}
 ok++;a.forEach((v,i)=>{if(typeof v!=='object'||v===null)return;let x,y;try{x=N.format(v)}catch(e){x='FERR '+e.message}try{y=O.format(b[i])}catch(e){y='FERR'}
 if(x!==y&&!seen.has(x)){seen.add(x);buf.push('##### '+f+'\n'+code.trim().slice(0,400)+'\n--NEW\n'+x.slice(0,2500)+'\n--OLD\n'+y.slice(0,1800));}});}
console.log('ok',ok,'bad',bad);fs.writeFileSync('ex.out',buf.join('\n'));}
