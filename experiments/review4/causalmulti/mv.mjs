import {N,O,rng,T,show,rel} from "./u.mjs";
const close=(a,b,t=1e-8)=>{if(typeof a=="number"&&typeof b=="number")return a===b||(isNaN(a)&&isNaN(b))||Math.abs(a-b)<=t*Math.max(1,Math.abs(a),Math.abs(b));if(a&&b&&typeof a=="object"&&typeof b=="object"){const k=Object.keys(a),l=Object.keys(b);return k.length==l.length&&k.every(q=>q=="dataUsage"||close(a[q],b[q],t))}return a===b};
const u=rng(31);
// mjca
const fr=o=>{const k=Object.keys(o);return {rows:null,cols:k,values:o[k[0]].map((_,i)=>k.map(q=>o[q][i]))}};
const n=40,A=[],B=[],C=[];for(let i=0;i<n;i++){A.push(["a","b","c"][u.i(3)]);B.push(["x","y"][u.i(2)]);C.push(["p","q","r","s"][u.i(4)])}
for(const lambda of ["indicator","Burt","adjusted"]){const m=T(()=>N.mjca(fr({A,B,C}),{lambda,reti:true}));if(typeof m=="string"){show(m);continue}
 const S=a=>a.reduce((x,y)=>x+y,0);show(lambda,Object.keys(m).join(),"inertiaT",m.inertiaT,"sum rowinertia",S(m.rowinertia??m.rowInertia??[0]),"rowinertia col",S(m.colinertia??m.colInertia??[0]),"J/Q-1",9/3-1);}
const mo=O.mjca(fr({A,B,C}),{lambda:"indicator",supcol:[3]}),mn=N.mjca(fr({A,B,C}),{lambda:"indicator",supcol:[3]});show(Object.keys(mn).filter(k=>!close(mn[k],mo[k])));
// supplementary twin: C supplementary where C = copy of A => coordinates of twin equal
{const m=N.mjca(fr({A,B,C:A.map(v=>"z"+v)}),{lambda:"indicator",supcol:[3]});show("twin",m.colpcoord);const s=N.mjca(fr({A,B,C}),{lambda:"indicator",subsetcat:[1,2,4,5]});show("subset inertia",s.inertiaT,s.rowinertia?.reduce((a,b)=>a+b,0),T(()=>N.mjca(fr({A,B,C}),{lambda:"indicator",subsetcat:[1,2,4,5]}).colinertia))}
// naive bayes
let bad=0;for(let it=0;it<200;it++){const n=30,g=Array.from({length:n},(_,i)=>["a","b","c"][i%3]),x=g.map(v=>(v=="b"?2:0)+u.n()),z=g.map(()=>["u","v"][u.i(2)]);const nd={x:[0,1,50,-80,3],z:["u","v","u",null,"w"]};const f=N.naiveBayes({x,z},g);const p=N.naiveBayesPredict(f,nd,{type:"raw"});
 const ref=nd.x.map((xv,i)=>{const L=["a","b","c"].map(c=>{const id=g.map((_,j)=>j).filter(j=>g[j]==c);const xs=id.map(j=>x[j]),m=N.mean(xs),s=N.sd?N.sd(xs):Math.sqrt(N.variance(xs));let l=Math.log(id.length/n)-.5*((xv-m)/s)**2-Math.log(s);if(nd.z[i]=="u"||nd.z[i]=="v")l+=Math.log(Math.max(id.filter(j=>z[j]==nd.z[i]).length/id.length,0)||.001);return l});const mx=Math.max(...L),e=L.map(l=>Math.exp(l-mx)),s=e.reduce((a,b)=>a+b);return e.map(v=>v/s)});
 if(!close(p,ref,1e-9)){bad++;if(bad<3)show(p,ref)}
 const f6=N.naiveBayes({x:x.map(v=>v*1e6),z},g);if(!close(N.naiveBayesPredict(f6,{x:nd.x.map(v=>v*1e6),z:nd.z},{type:"raw"}),p,1e-9)){bad++;show("scale",p,N.naiveBayesPredict(f6,{x:nd.x.map(v=>v*1e6),z:nd.z},{type:"raw"}),f.tables)}}
show("nb bad",bad);
{const f=N.naiveBayes({w:[0,0,0,1,2,3],x:[1,2,3,2,3,4]},["a","a","a","b","b","b"]);const f0=O.naiveBayes({w:[0,0,0,1,2,3],x:[1,2,3,2,3,4]},["a","a","a","b","b","b"]);for(const nd of [{w:[0,.001,.03,.04,.1,1],x:[2,2,2,2,2,2]}])show("sd0",N.naiveBayesPredict(f,nd,{type:"raw"}),O.naiveBayesPredict(f0,nd,{type:"raw"}))}
show("nb matrix",T(()=>N.naiveBayesPredict(N.naiveBayes([[1,2],[2,3],[4,5],[5,9]],["a","a","b","b"]),[[1],[5]],{type:"raw"})),T(()=>N.naiveBayesPredict(N.naiveBayes([[1,2],[2,3],[4,5],[5,9]],["a","a","b","b"]),[[1,""],[5,null]],{type:"raw"})));
// lda
{const g=Array.from({length:30},(_,i)=>["a","b","c"][i%3]),X=g.map(v=>[(v=="b"?1:0)+u.n(),(v=="c"?2:0)+u.n()]);const f=N.lda(X,g),o=O.lda(X,g);show("lda",close(f,o));const F=N.lda("g ~ x + y",{g,x:X.map(r=>r[0]),y:X.map(r=>r[1])});const q=X.slice(0,4).map(r=>r.map(v=>v+.1));show(close(N.ldaPredict(F,{newdata:{y:q.map(r=>r[1]),x:q.map(r=>r[0])}}).posterior.values,N.ldaPredict(f,{newdata:q}).posterior.values));
show("lda newdata float",T(()=>N.ldaPredict(F,{newdata:{y:Float64Array.from(q.map(r=>r[1])),x:Float64Array.from(q.map(r=>r[0]))}}).class),T(()=>N.ldaPredict(F,{newdata:q.map(r=>Float64Array.from(r))}).class));
show("lda formula I()",T(()=>{const F=N.lda("g ~ x + I(x^2)",{g,x:X.map(r=>r[0])});return [N.ldaPredict(F,{newdata:{x:[1,2]}})]}),T(()=>N.ldaPredict(N.lda("g ~ x + h",{g,x:X.map(r=>r[0]),h:g.map((_,i)=>["u","v"][i%2])}),{newdata:{x:[1,2],h:["u","v"]}})),T(()=>O.ldaPredict(O.lda("g ~ x + h",{g,x:X.map(r=>r[0]),h:g.map((_,i)=>["u","v"][i%2])}),{newdata:{x:[1,2],h:["u","v"]}})));
for(const [s,o] of [[1e-6,0],[1e6,0],[1,45000],[1e-6,1],[1e-3,1e12]]){const Z=X.map(r=>r.map(v=>v*s+o));show("lda s,o",s,o,T(()=>close(N.ldaPredict(N.lda(Z,g)).posterior.values,N.ldaPredict(f).posterior.values,1e-4)),T(()=>close(O.ldaPredict(O.lda(Z,g)).posterior.values,N.ldaPredict(f).posterior.values,1e-4)))}
const gl=[1,2,3];const gn=g.map(v=>({a:1,b:2,c:3})[v]);const gm=[...gn];gm[4]="";const h=T(()=>N.lda(X,gm)),h2=N.lda(X.filter((_,i)=>i!=4),gn.filter((_,i)=>i!=4));show("lda ''",T(()=>close(h.scaling,h2.scaling)),T(()=>close(h.counts,h2.counts)),h.dataUsage);
const cv=N.lda(X,gm,{CV:true});show("cv rows",cv.class.length,cv.posterior.cols,cv.posterior.values[4],cv.class[4]);}
