import {N,O,both,t} from './h.mjs';import {sav} from './sav.mjs';
const J={'男':[0x92,0x6a],'性':[0x90,0xab],'女':[0x8f,0x97],'ア':[0x83,0x41],'チ':[0x83,0x60],'ヂ':[0x83,0x61],'年':[0x94,0x4e],'齢':[0x97,0xee],'表':[0x95,0x5c]};
const sj=s=>Uint8Array.from([...s].flatMap(c=>J[c]??[c.charCodeAt(0)]));const u8=s=>new TextEncoder().encode(s);const L1=s=>{const m={'’':0x92,'“':0x93,'”':0x94,'–':0x96,'…':0x85,'œ':0x9c,'Š':0x8a,'š':0x9a,'ž':0x9e,'€':0x80,'™':0x99};return Uint8Array.from(s,c=>m[c]??c.charCodeAt(0))};
const mk=(vals,enc,o={})=>sav({vars:[{name:'V1',type:16,label:o.label},{name:'N',type:0}],rows:vals.map((v,i)=>[v,i]),enc,...o});
const show=(f,o)=>L=>{const r=L.readSav(f,o);return JSON.stringify([r.data.V1??Object.values(r.data)[0],Object.keys(r.data),r.variables[0].label,r.encoding,r.warnings])};
for(const code of [2,3]) {both('jp '+code,show(mk(['男性','女性'],sj,{code})));both('jp1 '+code,show(mk(['男','女'],sj,{code})));both('utf '+code,show(mk(['男性','é'],u8,{code})));}
both('CP932 name',show(mk(['男性','女性'],sj,{code:932,encName:'CP932'})));
both('UTF-8 wrong',show(mk(['男性','女性'],sj,{code:65001,encName:'UTF-8'})));
both('UTF-8 right',show(mk(['男性','女性'],u8,{code:65001,encName:'UTF-8'})));
both('ascii asked auto',show(mk(['男性','女性'],sj,{code:2}),{encoding:'auto'}));
both('names',show(sav({vars:[{name:'ア',type:16},{name:'ヂ',type:0},{name:'チ',type:0}],rows:[['表',1,2]],enc:sj,code:932,encName:'CP932',longNames:'ア=ア年齢\tヂ=ヂ表\tチ=チ'})));
both('names utf wrong',show(sav({vars:[{name:'ア',type:16},{name:'ヂ',type:0},{name:'チ',type:0}],rows:[['表',1,2]],enc:sj,code:65001,encName:'UTF-8',longNames:'ア=ア年齢\tヂ=ヂ表\tチ=チ'})));
const lat=[['Müller','Größe','Straße','weiß nicht'],['déjà vu','élève','créé','éléments','œuvre'],['Don’t know','it’s','can’t say'],['“Yes”','“No”'],['São Paulo','inflação','ações','não'],['años','niño','señor','corazón','¿Qué?'],['Åse','Bjørn','Kjær','æøå'],['Škoda','žena','š'],['ÀÉÈ','ÊÎ'],['50–60','60–70'],['±2','25°C','µg'],['Pokémon™','€5'],['‘a’'],['Größe’s “ä”'],['ÄÖÜ','äöü'],['naïveté','réélu','crées'],['Ñandú'],['façade','garçon'],['ÆØÅ','ØÆ'],['ÉTÉ','ÉCOLE','FRANÇAIS','ÉÉ']];
for(const code of [3]) for(const a of lat){const r=N.readSav(mk(a,L1,{code}));const o=O.readSav(mk(a,L1,{code}));const ok=JSON.stringify(r.data.V1)===JSON.stringify(o.data.V1);console.log(ok?'ok ':'DIFF',JSON.stringify(a),ok?'':JSON.stringify(r.data.V1)+r.warnings)}
