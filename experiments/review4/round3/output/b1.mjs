import {L,N,O,M,js,t,u,z,short} from "./common.mjs";
const cnt=Array.from({length:20},()=>Math.floor(5+4*u())),sz=cnt.map(()=>50+Math.floor(u()*20)),X=cnt.map(()=>[z(),z(),z(),z()]);
const sub=(a,e)=>JSON.parse(JSON.stringify(a),(k,v)=>v==="@"?e:v);
const cmp=(lab,f,nd)=>{const r={};for(const[k,m]of Object.entries(L)){r[k]=[js(t(()=>f(m,sub(nd,"")))),js(t(()=>f(m,sub(nd,null))))]}
 console.log(r.new[0]===r.new[1]?"ok  ":"DIFF",lab,r.mid[1]===r.new[1]?"":"mid-null differs",r.old[1]===r.new[1]?"":"old-null differs",r.new[0]===r.new[1]?short(r.new[1].match(/"newstatistics":\[[^\]]*\]/)?.[0]??r.new[1],120):short(r.new[0])+"\n  "+short(r.new[1]));};
for(const type of ["p","np","c","u","g","xbar.one"]){const s=type==="p"||type==="np"||type==="u"?{sizes:sz}:{};
 for(const nd of [["@"],["@","@"],["@",7],[7,"@",6],[7,8]]) cmp(type+js(nd),(m,x)=>m.qcc(cnt,{type,...s,newdata:x,...(s.sizes?{newsizes:x.map(()=>55)}:{})}),nd);
 if(s.sizes)cmp(type+" newsizes",(m,x)=>m.qcc(cnt,{type,...s,newdata:[5,6],newsizes:x}),["@","@"]),cmp(type+" newsizes1",(m,x)=>m.qcc(cnt,{type,...s,newdata:[5,6],newsizes:x}),["@",50]);}
for(const type of ["xbar","R","S"])for(const nd of [[["@","@","@","@"]],[["@",1,2,3]],[["@",1,2,3],["@","@","@","@"]],[[1,2,3,4]]])cmp(type+js(nd),(m,x)=>m.qcc(X,{type,newdata:x}),nd);
for(const fn of ["cusum","ewma"]){for(const nd of [[["@","@","@","@"]],[["@",1,2,3]],[[1,2,3,4]]])cmp(fn+js(nd),(m,x)=>m[fn](X,{newdata:x}),nd);for(const nd of [["@"],["@",1],[1,2]]){cmp(fn+js(nd),(m,x)=>m[fn](X.map(r=>r[0]),{newdata:x}),nd);cmp(fn+js(nd)+"newsizes",(m,x)=>m[fn](X.map(r=>r[0]),{newdata:nd.map(()=>1),newsizes:x}),nd)}}
const V=[X.map(r=>r.slice(0,3)),X.map(r=>[r[1]+r[0],r[2],r[3]])];
for(const nd of [[[["@","@","@"]],[["@","@","@"]]],[[["@",1,2]],[[1,1,2]]],[[[1,0,1]],[[1,1,2]]]])cmp("mqccT2"+js(nd),(m,x)=>m.mqcc(V,{type:"T2",newdata:x}),nd);
for(const nd of [[["@","@"]],[["@",1]],[[1,1]]])cmp("mqcc1"+js(nd),(m,x)=>m.mqcc(X.map(r=>r.slice(0,2)),{type:"T2.single",newdata:x}),nd);
cmp("typed",(m,x)=>m.qcc(X.map(r=>Float64Array.from(r)),{type:"xbar",newdata:[Float64Array.from([1,2,3,4])]}),[1]);
cmp("typedv",(m,x)=>m.cusum(X.map(r=>r[0]),{newdata:Float64Array.from([1,2,3,4])}),[1]);
cmp("mqcctyped",(m,x)=>m.mqcc(X.map(r=>r.slice(0,2)),{type:"T2.single",newdata:[Float64Array.from([1,2])]}),[1]);
