export function rng(s){return ()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export const mk=(s)=>{const u=rng(s);const N=()=>Math.sqrt(-2*Math.log(1-u()))*Math.cos(2*Math.PI*u());return{u,N,int:(a,b)=>a+Math.floor(u()*(b-a+1)),pick:(a)=>a[Math.floor(u()*a.length)]}}
// weighted LS value+slope by Householder-free MGS twice, basis centred/scaled
export function lls(x,y,w,x0,deg){const id=x.map((_,i)=>i).filter(i=>w[i]>0);const S=id.reduce((a,i)=>a+w[i],0);const m=id.reduce((a,i)=>a+w[i]*x[i],0)/S;const sp=Math.sqrt(id.reduce((a,i)=>a+w[i]*(x[i]-m)**2,0)/S)||1;
 const Q=[],R=[];const r=id.map(i=>Math.sqrt(w[i]));const yy=id.map((i,k)=>y[i]*r[k]);const b=[];
 for(let j=0;j<=deg;j++){let q=id.map((i,k)=>((x[i]-m)/sp)**j*r[k]);const nn=Math.hypot(...q);const rr=Array(j).fill(0);for(let p=0;p<3;p++)Q.forEach((c,a)=>{const t=c.reduce((s,v,i)=>s+v*q[i],0);rr[a]+=t;q=q.map((v,i)=>v-t*c[i])});const l=Math.hypot(...q);if(!(l>1e-9*nn))return lls(x,y,w,x0,deg-1);q=q.map(v=>v/l);Q.push(q);R.push([...rr,l]);}
 const t=(x0-m)/sp;const c=Array.from({length:deg+1},(_,j)=>t**j);const z=[];R.forEach((r,j)=>z.push((c[j]-z.reduce((s,v,a)=>s+v*r[a],0))/r[j]));
 let v=0,g=0;id.forEach((i,k)=>{const l=z.reduce((s,zz,a)=>s+zz*Q[a][k],0);v+=l*yy[k];g+=Math.abs(l*r[k])});return{v,g,deg}}
export function tric(x,x0,span,ex){const n=x.length;const d=x.map(v=>Math.abs(v-x0));let h;if(span<=1){h=d.slice().sort((a,b)=>a-b)[Math.floor(n*span+1e-5)-1]}else h=Math.max(...d)*span;return d.map((v,i)=>h>0?(v/h<1-1e-12?(1-(v/h)**3)**3*ex[i]:0):(v===0?ex[i]:0))}
export function genx(R,kind,n){const{u,N,int}=R;switch(kind){
case'unif':return Array.from({length:n},()=>u()*10);case'grid':return Array.from({length:n},(_,i)=>i+1);
case'ln1':return Array.from({length:n},()=>Math.exp(N()));case'ln2':return Array.from({length:n},()=>Math.exp(1.5*N()));case'ln3':return Array.from({length:n},()=>Math.exp(2.2*N()));
case'exp':return Array.from({length:n},()=>-Math.log(1-u()));case't2':return Array.from({length:n},()=>N()/Math.sqrt(-Math.log(1-u())));
case'ties':return Array.from({length:n},()=>int(1,8));case'two':return Array.from({length:n},(_,i)=>i%2?u():10+u());case'out':return Array.from({length:n},(_,i)=>i?u()*5:60);
case'dose':return Array.from({length:n},()=>[0,1,3,10,30,100,300,1000][int(0,7)]);case'pop':return Array.from({length:n},()=>Math.round(1000*Math.exp(1.8*N())));
case'near':return Array.from({length:n},()=>int(1,6)+1e-6*u()*int(0,1));case'date':return Array.from({length:n},()=>45000+int(0,400));}}
