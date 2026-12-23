// terms: list of {Z: n x k rows, g}, theta lower col-major each term
export function dense(y,X,terms,reml,w){const n=y.length,p=X[0].length;const W=w||y.map(()=>1);
 return th=>{const V=Array.from({length:n},(_,i)=>{const r=new Float64Array(n);r[i]=1/W[i];return r});let o=0;
  for(const t of terms){const k=t.Z[0].length;const L=Array.from({length:k},()=>new Array(k).fill(0));for(let j=0;j<k;j++)for(let i=j;i<k;i++)L[i][j]=th[o++];
   const B=t.Z.map(r=>L[0].map((_,j)=>r.reduce((s,v,i)=>s+v*L[i][j],0)));
   for(let i=0;i<n;i++)for(let j=0;j<=i;j++)if(t.g[i]===t.g[j]){let s=0;for(let a=0;a<k;a++)s+=B[i][a]*B[j][a];V[i][j]+=s}}
  let ld=0;for(let j=0;j<n;j++){for(let i=j;i<n;i++){let s=V[i][j];for(let a=0;a<j;a++)s-=V[i][a]*V[j][a];if(i===j){if(!(s>0))return Infinity;V[j][j]=Math.sqrt(s);ld+=Math.log(s)}else V[i][j]=s/V[j][j]}}
  const cols=[];let ldx=0;for(let c=0;c<=p;c++){const v=c<p?X.map(r=>r[c]):y.slice();for(let i=0;i<n;i++){let s=v[i];for(let a=0;a<i;a++)s-=V[i][a]*v[a];v[i]=s/V[i][i]}
   for(let q=0;q<2;q++)for(let k=0;k<c;k++){let s=0;for(let i=0;i<n;i++)s+=v[i]*cols[k][i];for(let i=0;i<n;i++)v[i]-=s*cols[k][i]}
   let s=0;for(const a of v)s+=a*a;if(c===p){const df=n-(reml?p:0);return ld+(reml?ldx:0)+df*(1+Math.log(2*Math.PI*s/df))}ldx+=Math.log(s);const m=Math.sqrt(s);cols.push(v.map(a=>a/m))}}}
export function nm(f,x0,step=.5,it=400){const n=x0.length;let S=[x0.slice(),...x0.map((_,i)=>x0.map((v,j)=>i===j?v+(Math.abs(v)*step||step):v))].map(x=>[f(x),x]);
 for(let k=0;k<it;k++){S.sort((a,b)=>a[0]-b[0]);if(S[n][0]-S[0][0]<1e-9)break;const c=x0.map((_,j)=>S.slice(0,n).reduce((s,r)=>s+r[1][j],0)/n);const P=a=>{const x=c.map((v,j)=>v+a*(S[n][1][j]-v));return[f(x),x]};
  const r=P(-1);if(r[0]<S[0][0]){const e=P(-2);S[n]=e[0]<r[0]?e:r}else if(r[0]<S[n-1][0])S[n]=r;else{const q=r[0]<S[n][0]?P(-.5):P(.5);if(q[0]<Math.min(r[0],S[n][0]))S[n]=q;else S=S.map((s,i)=>i?(x=>[f(x),x])(s[1].map((v,j)=>(v+S[0][1][j])/2)):s)}}
 S.sort((a,b)=>a[0]-b[0]);return{f:S[0][0],x:S[0][1]}}
