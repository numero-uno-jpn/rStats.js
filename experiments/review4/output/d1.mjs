import {N,O,both,t} from './h.mjs';import {sav} from './sav.mjs';
const day=86400,off=141428*day; // 1582-10-14 -> 1970
const dd=(n)=>off+n*day;
const vars=[{name:'D',type:0,fmt:[20,11,0],missing:{count:-3,vals:[dd(30000),dd(40000),dd(0)]}},{name:'T',type:0,fmt:[21,8,0],missing:{count:1,vals:[3600]}},{name:'DT',type:0,fmt:[22,20,0]},{name:'S',type:8,missing:{count:1,vals:[' x']}},{name:'N',type:0}];
const rows=[[dd(18000),59.9999999,dd(18000)+86399.99999,' x',1],[dd(35000),3600,dd(18000)+1.5,'x',2],[dd(0),86399.9999,dd(-1)+.25,'  y',99],[null,-1.25,null,'',null]];
const labels=[{var:0,items:[[dd(18000),'eighteen'],[dd(0),'zero']]},{var:1,items:[[3600,'one hour']]},{var:3,items:[[' x','lead'],['x','plain']]},{var:4,items:[[1,'one'],[99,'dk']]}];
const f=sav({vars,rows,labels});
const show=L=>r=>JSON.stringify({d:r.data,v:r.variables.map(v=>[v.name,v.type,v.valueLabels,v.userMissing]),e:r.encoding,w:r.warnings});
for(const o of [{},{dates:'iso'},{dates:'iso',userNa:true},{userNa:true}]) both(JSON.stringify(o),L=>show(L)(L.readSav(f,o)));
for(const o of [{dates:'iso'},{dates:'iso',userNa:true}]) both('asFactor '+JSON.stringify(o),L=>JSON.stringify(L.asFactor(L.readSav(f,o))));
