// Block Q18, F2: what a bound on the interpolant beside the direct fit does, by point and by the largest of a cell. pure.mjs: a bundle of the commit before
// with interpolantRow, localFit and lowered(m, x, w) (whether the polynomial of the full degree is undefined there) exported
setTimeout(()=>process.exit(1),110e3).unref();
const P=await import("./pure.mjs");P.setWarningHandler?.(()=>{});
let s=11;const u=()=>(s=(s*48271)%2147483647)/2147483647;
const age=p=>()=>u()<p?40:Math.round(20+45*u()),int=k=>()=>Math.floor(k*u());
const G={...Object.fromEntries([.3,.5,.6,.75].map(p=>["age"+p,age(p)])),int5:int(5),int8:int(8)};
const n2=r=>Math.hypot(...r),g1=r=>r.reduce((a,v)=>a+Math.abs(v),0),mean=a=>a.length?a.reduce((p,q)=>p+q,0)/a.length:NaN,f=v=>v.toFixed(2);
const T=2;for(const g in G)for(const degree of [1,2]){const R=[];let c=0;for(let k=0;k<100;k++)for(const n of [20,40])for(const span of [.5,.75]){const x=Array.from({length:n},G[g]);if(new Set(x).size<2)continue;c++;const st=P.loess(x,x,{span,degree,statistics:"none"}).loessState;if(!st.vertices)continue;
const m={...st.model,dropSquare:new Set()},{v}=st.vertices;const bad=v.map(t=>P.lowered(m,t,m.w));if(!bad.some(Boolean))continue;
const cmp=t=>{const a=P.interpolantRow(st.vertices,t),b=P.localFit(m,[t],m.w).value;return [n2(a),n2(b),g1(a),g1(b)]};
const M=(a,j)=>Math.max(...a.map(d=>d[j]));
const D=[...new Set(m.x.map(r=>r[0]))].map(cmp),K=v.slice(1).flatMap((b,i)=>bad[i]||bad[i+1]?[[1,2,3,4,5,6,7].map(j=>cmp(v[i]+(b-v[i])*j/8))]:[]);
R.push({data:D.some(d=>d[2]>T*d[3]),pt:K.some(q=>q.some(d=>d[2]>T*d[3])),max:K.some(q=>M(q,2)>T*M(q,3)),D:[M(D,0),M(D,1)],K:[M(K.flat(),0),M(K.flat(),1)]})}
const show=(nm,Z)=>`| ${nm} ${(100*Z.length/c).toFixed(0)}% sd data ${f(mean(Z.map(r=>r.D[0])))}>${f(mean(Z.map(r=>r.D[1])))} cells ${f(mean(Z.map(r=>r.K[0])))}>${f(mean(Z.map(r=>r.K[1])))} worse ${Z.filter(r=>Math.max(r.D[1],r.K[1])>Math.max(r.D[0],r.K[0])).length}/${Z.length}`;
console.log(g,degree,show("data",R.filter(r=>r.data)),show("point only",R.filter(r=>!r.data&&r.pt)),show("cellmax not data",R.filter(r=>!r.data&&r.max)))}
