export function rng(s){let a=s>>>0;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}}
export const norm=r=>Math.sqrt(-2*Math.log(1-r()))*Math.cos(2*Math.PI*r());
export function solve(a,b){const n=b.length,m=a.map((r,i)=>[...r,b[i]]);for(let k=0;k<n;k++){let p=k;for(let i=k+1;i<n;i++)if(Math.abs(m[i][k])>Math.abs(m[p][k]))p=i;if(Math.abs(m[p][k])<1e-9)return;[m[k],m[p]]=[m[p],m[k]];for(let i=0;i<n;i++)if(i!==k){const f=m[i][k]/m[k][k];for(let j=k;j<=n;j++)m[i][j]-=f*m[k][j]}}return m.map((r,i)=>r[n]/r[i])}
export function* comb(n,p,s=0){if(p===0){yield[];return}for(let i=s;i<=n-p;i++)for(const c of comb(n,p-1,i+1))yield[i,...c]}
export const loss=(X,y,w,t,b)=>{let s=0;for(let i=0;i<y.length;i++){let r=y[i];for(let j=0;j<b.length;j++)r-=X[i][j]*b[j];s+=w[i]*r*(t-(r<0?1:0))}return s};
export function brute(X,y,w,t){let best=Infinity,bb;for(const c of comb(y.length,X[0].length)){const b=solve(c.map(i=>X[i]),c.map(i=>y[i]));if(!b)continue;const l=loss(X,y,w,t,b);if(l<best){best=l;bb=b}}return{best,bb}}
