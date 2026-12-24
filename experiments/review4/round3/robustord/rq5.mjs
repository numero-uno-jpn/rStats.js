import {N} from "./h.mjs";
const d={"y":[8,6,6,6,5,7,9,8,9,1,9,11,7,4,5,6,4,3,8,3,6,8,3,5,7,4,8,9],"x":[4,3,4,3,1,2,4,4,2,1,4,3,1,1,0,4,0,2,2,0,1,4,0,0,4,4,3,4],"g":["b","a","c","a","a","c","a","c","a","c","b","c","c","c","c","b","c","a","a","b","c","b","a","a","b","a","b","b"]};
const tau=.25,c=d.g.map(v=>+(v=="c")),b2=d.g.map(v=>+(v=="b"));
// brute force over vertices of (1,x,gb)
const V=(y)=>{const X=d.x.map((x,i)=>[1,x,b2[i]]);let best=Infinity;const n=y.length;const det=(a,b,c)=>a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0]);
for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)for(let k=j+1;k<n;k++){const A=[X[i],X[j],X[k]],D=det(...A);if(!D)continue;const Y=[y[i],y[j],y[k]];const s=[0,1,2].map(m=>det(...A.map((r,q)=>r.map((v,l)=>l===m?Y[q]:v)))/D);let L=0;for(let q=0;q<n;q++){const r=y[q]-s[0]-s[1]*X[q][0+1]-s[2]*X[q][2];L+=r*(tau-(r<0?1:0))}if(L<best)best=L}return best};
// scale: residual of c on others
const l=N.lm("c ~ x + g",{c,x:d.x,g:b2});const r=l.residuals??N.residuals(l);const scale=Math.sqrt(tau*(1-tau)*r.reduce((s,v)=>s+v*v,0));
console.log("crit",N.qt(.95,24));
let p=V(d.y.map((v,i)=>v+0*c[i])),st=.0625;for(let b=0;b>-3.6;b-=st){const q=V(d.y.map((v,i)=>v-(b-st)*c[i]));console.log((b-st/2).toFixed(4),((q-p)/st/scale).toFixed(4));p=q}
