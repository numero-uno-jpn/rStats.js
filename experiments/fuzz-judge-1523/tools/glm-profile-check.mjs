// glmConfint against the definition, in code of its own (damped Newton on the convex likelihood; logit or log)
import { caseOf, makeCase } from "/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/src/cases.mjs";const R=await import(process.env.LIB);R.setWarningHandler?.(()=>{});
const sp=(e)=>e>0?e+Math.log1p(Math.exp(-e)):Math.log1p(Math.exp(e));

// Levenberg-Marquardt on the convex likelihood, columns scaled; returns {v,b}
function dev(X,y,off,pois,b0){const n=y.length,p=X[0]?.length??0;const sc=Array.from({length:p},(_,j)=>Math.max(...X.map(r=>Math.abs(r[j])))||1);let b=b0?b0.map((z,j)=>z*sc[j]):Array(p).fill(0);
 const obj=(b)=>{let s=0;for(let i=0;i<n;i++){let e=off[i];for(let j=0;j<p;j++)e+=X[i][j]/sc[j]*b[j];s+=pois?2*(Math.exp(e)-y[i]*e+(y[i]>0?y[i]*Math.log(y[i])-y[i]:0)):2*(y[i]*sp(-e)+(1-y[i])*sp(e))}return s};
 let v=obj(b),lam=1e-6,still=0;for(let k=0;k<600&&p;k++){const g=Array(p).fill(0),H=Array.from({length:p},()=>Array(p).fill(0));for(let i=0;i<n;i++){let e=off[i];for(let j=0;j<p;j++)e+=X[i][j]/sc[j]*b[j];const q=pois?Math.exp(e):1/(1+Math.exp(-e)),w=pois?q:q/(1+Math.exp(e)),r=!pois&&y[i]===1?-1/(1+Math.exp(e)):q-y[i];for(let j=0;j<p;j++){const a=X[i][j]/sc[j];g[j]+=r*a;for(let h=0;h<p;h++)H[j][h]+=w*a*X[i][h]/sc[h]}}
  const tr=Math.max(...H.map((r,j)=>r[j]),1e-12);let ok=false;for(let t=0;t<40;t++){const A=H.map((r,j)=>[...r.map((z,h)=>z+(h===j?lam*tr:0)),g[j]]);for(let c=0;c<p;c++){let m=c;for(let r=c;r<p;r++)if(Math.abs(A[r][c])>Math.abs(A[m][c]))m=r;[A[c],A[m]]=[A[m],A[c]];for(let r=0;r<p;r++)if(r!==c){const f=A[r][c]/A[c][c];for(let h=c;h<=p;h++)A[r][h]-=f*A[c][h]}}
   const z=b.map((u,j)=>u-A[j][p]/A[j][j]),w=obj(z);if(w<v){still=v-w<1e-12*(1+v)?still+1:0;b=z;v=w;lam=Math.max(lam/10,1e-16);ok=true;break}lam*=10}
  if(!ok||still>3)break}return {v,b:b.map((z,j)=>z/sc[j])}}
let bad=0,n=0;const check=(c)=>{const v=c.args.v,d=c.frames.d;if(!["binomial","poisson"].includes(v.family))return;const names=Object.keys(d).filter(e=>e!=="y");let X=d.y.map(()=>[1]);for(const k of names){const z=d[k];if(typeof z.find(e=>e!==null)==="string"){const L=[...new Set(z)].sort();X=X.map((r,i)=>[...r,...L.slice(1).map(l=>+(z[i]===l))])}else X=X.map((r,i)=>[...r,z[i]])}
 if(X.some(r=>r.some(e=>e===null||Number.isNaN(e)))||d.y.includes(null))return;
 let q;try{q=R.glmConfint(R.glm("y ~ "+names.join(" + "),d,{family:v.family}),{level:v.level})}catch(e){return}
 if(q.lower.length!==X[0].length)return;const P=v.family==="poisson",cut=R.qchisq(v.level,1),F0=dev(X,d.y,d.y.map(()=>0),P),D0=F0.v,out=[];n++;
 for(let j=0;j<X[0].length;j++){const Z=X.map(r=>r.filter((_,h)=>h!==j)),prof=(t)=>{const at=(u,b)=>dev(Z,d.y,X.map(r=>r[j]*u),P,b);let b=F0.b.filter((_,h)=>h!==j),w;const a=F0.b[j];for(let k=1;k<=24;k++){w=at(a+(t-a)*k/24,b);b=w.b}return Math.min(w.v,at(t).v)-D0};const sx=Math.max(...X.map(r=>Math.abs(r[j])),1e-300);
  for(const s of ["lower","upper"]){const L=q[s][j];if(Number.isFinite(L)){const e=prof(L);if(Math.abs(e-cut)>1e-3*cut)out.push(`${s}${j} ${L}: ${e} not ${cut}`)}else if(Number.isNaN(L))out.push(s+j+" NaN");else{const e=prof(F0.b[j]+Math.sign(L)*60/sx);if(e>cut*(1+1e-3))out.push(`${s}${j} ${L}: ${e} 60/max|x| beyond the estimate`)}}}
 if(out.length){bad++;console.log(c.id,JSON.stringify(v),"n",d.y.length,out.slice(0,3).join(" | "))}};
for(const id of process.argv.slice(2))check(caseOf(id));console.log("named",n,"bad",bad);
const end=Date.now()+35000;for(let i=0;i<60000&&Date.now()<end;i++){const c=makeCase("tables",12200000000+i,i%2===0);if((c.args.kind??c.args.fn)==="glmConfint")check(c)}console.log("checked",n,"bad",bad);
