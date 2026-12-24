export const N=await import('../lib/new.mjs'), O=await import('../lib/old.mjs');
N.setWarningHandler?.(()=>{});O.setWarningHandler?.(()=>{});
let s=12345;export const seed=v=>{s=v>>>0};
export const U=()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296};
export const G=()=>Math.sqrt(-2*Math.log(1-U()))*Math.cos(2*Math.PI*U());
export const T=f=>{try{return f()}catch(e){return {err:e.message}}};
export const rd=(a,b)=>{ // max rel diff
 if(a===undefined||b===undefined)return a===b?0:Infinity;
 if(Array.isArray(a)){if(!Array.isArray(b)||a.length!==b.length)return Infinity;return a.reduce((m,v,i)=>Math.max(m,rd(v,b[i])),0)}
 if(Number.isNaN(a)&&Number.isNaN(b))return 0;if(a===b)return 0;const d=Math.abs(a-b)/Math.max(Math.abs(a),Math.abs(b),1e-12);return Number.isNaN(d)?Infinity:d};
export const ad=(a,b)=>Array.isArray(a)?a.reduce((m,v,i)=>Math.max(m,ad(v,b[i])),0):Number.isNaN(a)&&Number.isNaN(b)?0:Number.isNaN(a-b)?Infinity:Math.abs(a-b);
export function solve(A,B){const n=A.length;const M=A.map((r,i)=>[...r,...B[i]]);const w=M[0].length;let ld=0;for(let c=0;c<n;c++){let p=c;for(let r=c+1;r<n;r++)if(Math.abs(M[r][c])>Math.abs(M[p][c]))p=r;[M[c],M[p]]=[M[p],M[c]];ld+=Math.log(Math.abs(M[c][c]));for(let r=c+1;r<n;r++){const f=M[r][c]/M[c][c];if(f)for(let k=c;k<w;k++)M[r][k]-=f*M[c][k]}}
 for(let c=n-1;c>=0;c--){for(let k=n;k<w;k++){let v=M[c][k];for(let j=c+1;j<n;j++)v-=M[c][j]*M[j][k];M[c][k]=v/M[c][c]}}return{X:M.map(r=>r.slice(n)),ld}}
export const f6=v=>Array.isArray(v)?'['+v.map(f6).join(', ')+']':typeof v==='number'?+v.toPrecision(7):v;
