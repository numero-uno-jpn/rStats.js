import {N,M,O,T} from './c.mjs';
// O2 minimal
const M0=[2.1,3.4,1.9,4.2,3.3,5.1,2.8,4.6,3.9,5.4,2.5,4.8],pre=[1.0,2.2,1.4,2.9,1.1,3.0,2.4,2.0,2.6,3.5,0.9,3.3],X=[0,1,0,1,0,1,0,1,0,1,0,1],G=["a","a","a","a","a","a","b","b","b","b","b","b"],Y=[3.0,5.1,2.2,6.3,4.4,7.0,3.1,6.6,5.0,7.7,3.6,6.1],C=[3,1,4,1,5,9,2,6,5,3,5,8];
const d={M:M0,pre,X,G,Y,C};const m="I(M - pre)";
for(const f of ["pre * G","G + G:pre","C + pre","I(C - pre) + C","M:G","M:G + G"])console.log(("Y ~ X + "+m+" + "+f).padEnd(40),[N,M,O].map(L=>{const fy=L.lm("Y ~ X + "+m+" + "+f,d);const s=T(()=>L.sobelTest(L.lm(m+" ~ X",d),fy,{treat:"X",mediator:m}));return (s.err?"ERR "+s.err.slice(0,120):"b="+s.b.toFixed(6)+" ab="+s.ab.toFixed(6))+" R2="+(N.summaryLm?.(fy)?.rSquared??0).toFixed(6)}).join("\n        | "));
// origin of G:M : code M+10
const d2={...d,M:M0.map(v=>v+10)};console.log("M:G, M+10",[N].map(L=>L.sobelTest(L.lm(m+" ~ X",d2),L.lm("Y ~ X + "+m+" + M:G",d2),{treat:"X",mediator:m}).b));
for(const [n,p1,pw] of [[10,.95,.8],[10,.96,.8],[10,.97,.8]])console.log(n,p1,[N,M,O].map(L=>{const a=T(()=>L.powerPropTest({n,p1,power:pw}));return a.err??a.p2+" "+JSON.stringify(a.warnings)}).join(" | "));
console.log("check",N.powerPropTest({n:10,p1:.96,p2:.4099}).power);
