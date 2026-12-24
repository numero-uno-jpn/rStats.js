export function rng(seed){let s=seed>>>0;const u=()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296};
const nrm=()=>Math.sqrt(-2*Math.log(u()+1e-300))*Math.cos(2*Math.PI*u());const int=(a,b)=>a+Math.floor(u()*(b-a+1));const pick=a=>a[int(0,a.length-1)];const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=int(0,i);[a[i],a[j]]=[a[j],a[i]]}return a};return{u,nrm,int,pick,shuf}}
export function solve(A,b){const n=b.length,m=A.map((r,i)=>[...r,b[i]]);for(let k=0;k<n;k++){let p=k;for(let i=k+1;i<n;i++)if(Math.abs(m[i][k])>Math.abs(m[p][k]))p=i;if(Math.abs(m[p][k])<1e-9)return null;[m[k],m[p]]=[m[p],m[k]];for(let i=0;i<n;i++)if(i!==k){const f=m[i][k]/m[k][k];for(let j=k;j<=n;j++)m[i][j]-=f*m[k][j]}}return m.map((r,i)=>r[n]/r[i])}
export function*combs(n,p,s=0){if(p===0){yield[];return}for(let i=s;i<=n-p;i++)for(const c of combs(n,p-1,i+1))yield[i,...c]}
export const quiet=()=>{console.warn=()=>{}};
