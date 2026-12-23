// An independent criterion of a mixed model with one grouping factor: V = I + Z T T' Z' formed by group, Cholesky.
export function rng(s){return ()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export const norm=r=>Math.sqrt(-2*Math.log(1-r()))*Math.cos(2*Math.PI*r());
function chol(a){const n=a.length,l=a.map(r=>r.slice());for(let j=0;j<n;j++){for(let k=0;k<j;k++)for(let i=j;i<n;i++)l[i][j]-=l[i][k]*l[j][k];const d=Math.sqrt(l[j][j]);if(!(d>0))return;for(let i=j;i<n;i++)l[i][j]/=d;for(let k=j+1;k<n;k++)l[j][k]=0}return l}
/** X: rows, y, g: group index, z: rows of 1 or 2 columns, orthonormalised by the caller. T by columns: [a] or [a, b, d] */
export function problem(X,y,g,z){const n=y.length,p=X[0].length;
 // orthonormal X (twice) and y - Xb
 const Q=Array.from({length:p},(_,k)=>X.map(r=>r[k]));for(let pass=0;pass<2;pass++)for(let k=0;k<p;k++){for(let j=0;j<k;j++){let s=0;for(let i=0;i<n;i++)s+=Q[j][i]*Q[k][i];for(let i=0;i<n;i++)Q[k][i]-=s*Q[j][i]}const s=Math.sqrt(Q[k].reduce((a,v)=>a+v*v,0));Q[k]=Q[k].map(v=>v/s)}
 let r=y.slice();for(let pass=0;pass<2;pass++)for(const q of Q){let s=0;for(let i=0;i<n;i++)s+=q[i]*r[i];r=r.map((v,i)=>v-s*q[i])}
 const groups=new Map();g.forEach((v,i)=>{if(!groups.has(v))groups.set(v,[]);groups.get(v).push(i)});
 const gs=[...groups.values()];
 return (t,reml=true)=>{let ld=0;const A=Array.from({length:p+1},()=>new Array(p+1).fill(0));
  for(const rows of gs){const m=rows.length;const w=rows.map(i=>t.length===1?[z[i][0]*t[0]]:[z[i][0]*t[0]+z[i][1]*t[1],z[i][1]*t[2]]);
   const l=chol(w.map((a,i)=>w.map((b,j)=>(i===j?1:0)+a.reduce((s,v,k)=>s+v*b[k],0))));if(!l)return Infinity;
   for(let i=0;i<m;i++)ld+=2*Math.log(l[i][i]);
   const c=[...Q,r].map(col=>{const v=rows.map(i=>col[i]);for(let i=0;i<m;i++){for(let k=0;k<i;k++)v[i]-=l[i][k]*v[k];v[i]/=l[i][i]}return v});
   for(let a=0;a<=p;a++)for(let b=0;b<=a;b++){let s=0;for(let i=0;i<m;i++)s+=c[a][i]*c[b][i];A[a][b]+=s;if(a!==b)A[b][a]+=s}}
  const L=chol(A);if(!L)return Infinity;const prss=L[p][p]**2;let lx=0;for(let k=0;k<p;k++)lx+=2*Math.log(L[k][k]);const df=reml?n-p:n;
  return ld+(reml?lx:0)+df*(1+Math.log(2*Math.PI*prss/df))}}
export function sets(kind,seed){const r=rng(seed*7919+13);const big=kind.startsWith('m');
 const k=(big?10:4)+Math.floor(r()*(big?20:8)),d={y:[],x:[],x2:[],id:[]};const s0=[0,.5,1,2][Math.floor(r()*4)],s1=[0,0,.5,1][Math.floor(r()*4)];const xk=Math.floor(r()*4);const heavy=r()<.25,p2=r()<.5;
 if(kind.startsWith('h')){const big=kind.endsWith('m');const k=(big?8:4)+Math.floor(r()*8),out=r()<.6;for(let i=0;i<k;i++){const m=1+Math.floor(r()*(big?6:3)),a=s0*norm(r),b=s1*norm(r);for(let j=0;j<m;j++){const x=xk<2?1+Math.floor(r()*6):norm(r);d.id.push('g'+i);d.x.push(x);d.x2.push(xk===2?Math.floor(r()*4):norm(r));d.y.push(20+a+b*x+norm(r)*2)}}if(out)d.x[Math.floor(r()*d.x.length)]*=[3,10,100][Math.floor(r()*3)];return{d,p2}}
 for(let i=0;i<k;i++){const m=big?3+Math.floor(r()*8):1+Math.floor(r()*4),a=s0*norm(r),b=s1*norm(r),xm=xk===3?norm(r):0;for(let j=0;j<m;j++){let x=xk===0?j:xk===1?Math.round(5+1.5*norm(r)):xm+norm(r);const x2=norm(r);const e=norm(r)*(heavy&&r()<.1?8:1);d.id.push('g'+i);d.x.push(x);d.x2.push(x2);d.y.push(2+.3*x+a+b*x+e)}}
 return {d,p2}}
