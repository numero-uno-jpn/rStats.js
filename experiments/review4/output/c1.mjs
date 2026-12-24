import {N,O,t,both,rng} from './h.mjs';
const p=(n,f)=>both(n,L=>{const r=f(L);return JSON.stringify({d:r.data,c:r.columns?.map(c=>c.type),w:r.warnings,v:r.variables})});
// escapes
p('esc',L=>L.readCsv('a,b\n"x\\x2Ay","\\040z"\n"\\101\\n","q\\"r"\n',{allowEscapes:true}));
p('esc2',L=>L.readTable('a b\n\\x41 \\0601\n\\x4 \\8\n',{header:true,allowEscapes:true}));
p('esc nums',L=>L.readCsv('a\n\\x31\\x32\n5\n',{allowEscapes:true}));
p('esc sep',L=>L.readCsv('a,b\nC:\\temp,1\nD:\\x,2\n',{allowEscapes:true}));
p('noesc',L=>L.readCsv('a,b\nC:\\temp,1\n'));
p('esc end',L=>L.readCsv('a,b\n1,x\\\n2,y\n',{allowEscapes:true}));
p('esc 377',L=>L.readCsv('a\n\\377\\400\\0\n',{allowEscapes:true}));
p('proto',L=>L.readCsv('__proto__,b\n1,2\n',{checkNames:false}));
console.log(Object.keys(N.readCsv('__proto__,b\n1,2\n',{checkNames:false}).data));
