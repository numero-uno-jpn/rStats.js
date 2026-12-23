import {N,M,O,T} from './c.mjs';
const a=[1.2,3.4,2.2,5.1,4.4,3.9,2.8],b=[2.1,3.3,4.7,1.9,3.8,2.6],y=[3,1,4,1.5,5.9,2.6,5.3,5.8],g=["a","a","a","a","b","b","b","b"];
const p=o=>o.err??(o.pValue??o.p??JSON.stringify(o).slice(0,80));
for(const f of ["tTest","wilcoxTest","shapiroTest","ksTest","varTest","corTest","signTest","zTest","kruskalTest","bartlettTest","pageTest","friedmanTest","quadeTest","jonckheereTest","moodTest","ansariTest","poissonTest","binomTest","permTest","adTest","lillieTest"]){if(!N[f])continue;const A=/kruskal|bart|page|fried|quade|jonck/.test(f)?[[a.slice(0,3),b.slice(0,3),y.slice(0,3)],[b.slice(0,3),y.slice(0,3),a.slice(0,3)]]:/pois|bin/.test(f)?[3,7]:[a,b];
 const go=(L)=>{const o=[];const c=(...z)=>o.push(p(T(()=>L[f](...z))));A.map(c);A.forEach(c);new Map([["a",A[0]],["k",A[1]]]).forEach(c);new Map([[1,A[0]],["y ~ g",A[1]]]).forEach(c);new Map([[A[0],A[0]],[g,A[1]]]).forEach(c);new Set(A).forEach(c);Object.entries({q:A[0]}).forEach(([k,v],i,z)=>c(v));Float64Array.from([1]);return o};
 console.log(f,"base",A.map(x=>p(T(()=>N[f](x)))).join(","),"\n N",go(N).join(" ; "),"\n O",go(O).join(" ; "))}
