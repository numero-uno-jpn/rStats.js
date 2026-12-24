import {L} from "./h.mjs";const m=L.new;const X=[6,4,5,4,5,5,4,5,5,5],Y=[5,3,4,3,7,4,3,2,4,4.5];
for(const l of ["En","Ja","De","Es","Fr","Ko","Pt","Zh"]){const locale=m["locale"+l]();console.log(l);
 for(const a of ["two.sided","less","greater"]){console.log("  ",a,m.report(m.binomTest(7,20,{alternative:a}),{locale}),"|",m.report(m.tTest(X,Y,{alternative:a}),{locale}),"|",m.format(m.tTest(X,Y,{alternative:a}),{locale}).split("\n").find(s=>/altern|hyp|hip|対立|대립|备择/i.test(s)))}
 console.log("  ",["increasing","decreasing"].map(a=>m.report(m.jonckheereTest([...X,...Y],[...X.map(()=>1),...Y.map(()=>2)],{alternative:a}),{locale})).join(" | "))}
const q=m.report(m.fisherTest([[3,0],[0,5]],{alternative:"greater"}));console.log(q,m.report(m.fisherTest([[3,0],[0,5]])));
