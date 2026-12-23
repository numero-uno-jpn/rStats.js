import {N,O,both} from './h.mjs';
const chars="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz .<(+|&[]!$*);^-/|,%_>?`:#@'=\"";
const tbl=Array(256).fill('0');[...chars].forEach((c,i)=>tbl[64+i]=c);
const b30=n=>(n<0?'-':'')+Math.abs(n).toString(30).toUpperCase()+'/';const s=t=>b30(t.length)+t;
const num=v=>v===null?'*.':b30(v);
export function por(vars,rows,labels=[]){let o='SPSSPORT'+'A'+s('20200101')+s('120000')+'1'+s('PROD')+'4'+b30(vars.length)+'5'+b30(11);
 for(const v of vars){o+='7'+b30(v.w??0)+s(v.n)+(v.f??[5,8,2]).map(b30).join('')+(v.f??[5,8,2]).map(b30).join('');for(const [k,...x] of v.miss??[])o+=k+x.map(y=>typeof y==='number'?num(y):s(y)).join('');if(v.l)o+='C'+s(v.l);}
 for(const [ns,items] of labels)o+='D'+b30(ns.length)+ns.map(s).join('')+b30(items.length)+items.map(([v,t])=>(typeof v==='number'?num(v):s(v))+s(t)).join('');
 o+='F'+rows.map(r=>r.map((v,i)=>vars[i].w?s(v):num(v)).join('')).join('')+'Z';
 const head='ASCII SPSS PORT FILE'.padEnd(200)+tbl.join('');let all=head+o;while(all.length%80)all+='Z';return new TextEncoder().encode(all.match(/.{80}/gs).join('\r\n')+'\r\n');}
const f=por([{n:'A',miss:[['B',90,99],['8',-1]]},{n:'B',miss:[['8',-1],['9',0]]},{n:'C',miss:[['A',50]]},{n:'S',w:8,f:[1,8,0],miss:[['8',' x']]},{n:'D',f:[20,11,0]}],[[95,5,49,' x',12219379200],[-1,-5,50,'x',12219379200+86400*3],[1,-1,51,"?`:#@'=\"",0],[89,0,3,'  a>?',null]],[[['A'],[[1,'one'],[-1,'neg']]],[['S'],[[' x','lead'],['x','pl?']]],[['D'],[[12219379200,'epoch']]]]);
for(const o of [{},{userNa:true},{dates:'iso'}]) both(JSON.stringify(o),L=>{const r=L.readPor(f,o);return JSON.stringify([r.data,r.variables.map(v=>[v.name,v.type,v.valueLabels,v.userMissing])])});
