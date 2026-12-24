import * as O from './or.mjs';
// smallest relative remainder of free regressors outside span(G, other regs) over observed rows (Householder-like MGS x3)
export function identified(c){const S=O.setup(c.y,c.d,c.D,c.s,0);const cols=[...S.G.map(g=>S.obs.map(t=>g[t])),...c.X.filter((_,i)=>!(c.fixed&&i===0)).map(x=>S.obs.map(t=>x[t]))];const k=S.G.length;const B=[];let mn=1;
 cols.forEach((v,i)=>{const n0=Math.sqrt(O.dot(v,v));let w=v.map(a=>a/(n0||1));for(let r=0;r<3;r++)for(const b of B){const f=O.dot(b,w);w=w.map((a,j)=>a-f*b[j])}const n1=Math.sqrt(O.dot(w,w));if(i>=k)mn=Math.min(mn,n1);if(n1>1e-10)B.push(w.map(a=>a/n1))});return mn}
