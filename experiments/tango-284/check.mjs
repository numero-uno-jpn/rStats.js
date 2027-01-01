const R=await import(process.argv[2]);
// statistic at delta = p1 - p2 (p12 = q + delta, p21 = q)
const qhat=(b,c,n,d)=>{const B=(2*n-b+c)*d-b-c,C=-c*d*(1-d),s=Math.sqrt(Math.max(0,B*B-8*n*C));return B<=0?(s-B)/(4*n):-2*C/(s+B)};
const stat=(b,c,n,d)=>{const q=qhat(b,c,n,d),v=n*(2*q+d*(1-d)),u=b-c-n*d;return u===0?0:v<=0?Math.sign(u)*Infinity:u/Math.sqrt(v)};
const ci=(b,c,n,lv)=>{const z=R.qnorm((1+lv)/2),e=(b-c)/n,root=(lo,hi,t)=>{for(let i=0;i<200;i++){const m=(lo+hi)/2;if(m===lo||m===hi)break;stat(b,c,n,m)>t?lo=m:hi=m}return(lo+hi)/2};
 return[stat(b,c,n,-1)<=z?-1:root(-1,e,z),stat(b,c,n,1)>=-z?1:root(e,1,-z)]};
for(const[b,c,n,l]of[[53,16,300,.95],[1,0,44,.95],[0,6,20,.95],[86,150,1600,.99],[3,0,3,.95],[0,0,10,.95],[5,5,10,.95]])console.log(b,c,n,l,ci(b,c,n,l).join(" "));
// the restricted maximum against a golden-section search of the trinomial likelihood
let worst=0,mono=0,N=0;let s=7;const u=()=>(s=s*48271%2147483647)/2147483647;
for(let k=0;k<4000;k++){const n=1+Math.floor(u()*60),b=Math.floor(u()*(n+1)),c=Math.floor(u()*(n-b+1)),d=u()*1.98-.99;const lo=Math.max(0,-d),hi=(1-d)/2;if(hi<=lo)continue;N++;
 const xl=(a,p)=>a===0?0:p<=0?-Infinity:a*Math.log(p),L=q=>xl(b,q+d)+xl(c,q)+xl(n-b-c,1-2*q-d);let a=lo,e=hi;const g=(Math.sqrt(5)-1)/2;for(let i=0;i<90;i++){const x=e-g*(e-a),y=a+g*(e-a);L(x)>L(y)?e=y:a=x}
 const q=qhat(b,c,n,d),m=(a+e)/2;worst=Math.max(worst,L(m)-L(Math.min(hi,Math.max(lo,q))));if(q<lo-1e-12||q>hi+1e-12)mono++;
}
console.log("restricted MLE: cases",N,"likelihood missed at most",worst,"outside the range",mono);
// one crossing per side, and agreement with McNemar at 0
let bad=0,mc=0;for(let k=0;k<1500;k++){const n=2+Math.floor(u()*60),b=Math.floor(u()*(n+1)),c=Math.floor(u()*(n-b+1));let p=Infinity;for(let i=-999;i<1000;i++){const t=stat(b,c,n,i/1000);if(t>p+1e-9){bad++;break}p=t}
 if(b+c>0){const x=R.mcnemarTest([[n-b-c,b],[c,0]],{correct:false});mc=Math.max(mc,Math.abs(stat(b,c,n,0)**2-x.statistic));const [l,h]=ci(b,c,n,.95);if((l>0||h<0)!==(x.pValue<0.05))bad++}}
console.log("not monotone or not matching the test",bad,"chi-squared difference",mc);
