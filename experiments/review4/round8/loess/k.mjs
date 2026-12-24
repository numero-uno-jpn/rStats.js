import {L,ownDirect} from "./gen.mjs";
// a: a value (17) in 47 of 100 rows, the line x/4, one observation (x = 18) 5.5 too high; gaussian, span .5
const x=[...Array(47).fill(17)];for(const v of [0,0,0,0,2,3,4,4,6,6,7,7,8,8,9,11,11,12,14,15,15,15,15,18,19,20,22,22,23,23,24,24,26,26,27,27,28,30,31,31,32,33,35,35,35,36,36,36,37,39,40,40,40])x.push(v);
const y=x.map(v=>v/4+(v===18?5.5:0)),at=[15,17,18,19,20,22,23,24],o={span:.5};
for(const k of ["old","mid","new"]){const f=L[k].loess(x,y,o);console.log(k,f.surface,"s",f.s.toFixed(3),at.map(v=>v+":"+f.fitted[x.indexOf(v)].toFixed(2)).join(" "),f.warnings,"se at 20",L[k].predictLoess(f,[20],{se:true}).se[0].toFixed(2))}
console.log("own exact ",at.map(v=>v+":"+ownDirect(x,y,v,o).toFixed(2)).join(" "),"truth",at.map(v=>v/4).join(" "));
const size=k=>x.reduce((s,_,j)=>{const f=L[k].loess(x,x.map((_,i)=>+(i===j)),{...o,statistics:"none"});return s+Math.abs(f.fitted[x.indexOf(20)])},0);console.log("row size at 20: new",size("new"),"old",size("old"));
// b: one more row at 17
const X=[...x,17],Y=[...y,17/4];for(const nn of ["old","new"]){const f=L[nn].loess(X,Y,o);console.log("one more 17",nn,f.surface,at.map(v=>v+":"+f.fitted[X.indexOf(v)].toFixed(2)).join(" "),f.warnings.length)}
// years: one low value at 2021
const a=[2018,2019,2020,2020,2018,2020,2020,2024,2020,2024,2018,2020,2013,2010,2024,2020,2020,2020,2020,2011,2020,2013,2020,2016,2023,2020,2020,2020,2020,2018,2014,2023,2019,2020,2020,2020,2020,2020,2021,2014],b=[5.7,6.1,6.5,5.5,5.3,6.2,6.1,9.2,6.6,4.3,5.6,6.3,4.4,2.8,12.6,-2.1,5.2,5.7,5.7,3.1,6.8,4.2,5.5,5.1,7.3,6.2,5.6,5.6,6.3,5.4,4,7.5,5.9,5.2,6.4,5.5,6.3,6.2,-0.1,4.2];
for(const fam of ["gaussian","symmetric"])for(const k of ["old","mid","new"]){const f=L[k].loess(a,b,{span:2/3,degree:1,family:fam});console.log(fam,k,f.surface,"2020",f.fitted[a.indexOf(2020)].toFixed(2),"2021",f.fitted[a.indexOf(2021)].toFixed(2),f.warnings.join())}
