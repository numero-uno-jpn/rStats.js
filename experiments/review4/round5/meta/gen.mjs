import {rng} from "./h.mjs";
export function make(s){const u=rng(s);const J=3+(u()<.3),n=7+Math.floor(u()*8);const mode=["dummy","mixed","full","two"][s%4];
 const y=[],V=[],Z=[],st=[],id=[];const L=Array.from({length:J},(_,i)=>Array.from({length:i+1},()=>u.n()*.5));
 for(let i=0;i<n;i++){const z=Array.from({length:J},()=>u.n());const m=1+Math.floor(u()*3);const c0=i%J,c1=(i+1)%J;const allowed=mode==="full"||mode==="two"?null:(J===3?[[0,1],[1,2]]:[[0,1],[1,2],[2,3],[0,3]])[i%(J===3?2:4)];
  for(let e=0;e<m;e++){const row=Array.from({length:J},(_,a)=>allowed&&!allowed.includes(a)?0:mode==="dummy"?+(allowed[e%2]===a):+(u.n()).toFixed(2));
   const v=.02+.1*u();y.push(+(row.reduce((a,b,ii)=>a+b*L[ii].reduce((g,h,jj)=>g+h*z[jj],0),0)+Math.sqrt(v)*u.n()).toFixed(3));V.push(+v.toFixed(3));Z.push(row);st.push(i);id.push(y.length-1);}}
 const method=u()<.5?"REML":"ML";const data={st:st.map(i=>"s"+i),id:id.map(i=>"e"+i)};for(let a=0;a<J;a++)data["x"+a]=Z.map(r=>r[a]);
 const f="~ 0 + "+Array.from({length:J},(_,a)=>"x"+a).join(" + ")+" | st";
 return {y,V,Z,st,id,J,mode,method,o:{random:mode==="two"?[f,"~ 1 | id"]:f,struct:"GEN",data,method}};}
export function eig(A){A=A.map(r=>r.slice());const n=A.length;for(let k=0;k<100;k++)for(let p=0;p<n;p++)for(let q=p+1;q<n;q++){if(Math.abs(A[p][q])<1e-18)continue;const t0=(A[q][q]-A[p][p])/(2*A[p][q]),t=Math.sign(t0||1)/(Math.abs(t0)+Math.sqrt(t0*t0+1)),c=1/Math.sqrt(t*t+1),s=t*c;for(let i=0;i<n;i++){const x=A[i][p],y=A[i][q];A[i][p]=c*x-s*y;A[i][q]=s*x+c*y;}for(let i=0;i<n;i++){const x=A[p][i],y=A[q][i];A[p][i]=c*x-s*y;A[q][i]=s*x+c*y;}}return A.map((r,i)=>r[i]).sort((a,b)=>a-b);}
export const cor=(J,r)=>{const R=Array.from({length:J},()=>Array(J).fill(1));let z=0;for(let i=0;i<J;i++)for(let j=i+1;j<J;j++)R[i][j]=R[j][i]=r[z++];return R;};
