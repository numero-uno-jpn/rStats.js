import {r} from './lib.mjs';
const V=(A,B,R)=>{const s2=1+B*B,e=Math.exp(-A*A/(2*s2)),f=e/Math.sqrt(2*Math.PI*s2),g=-A*B*e/Math.sqrt(2*Math.PI*s2**3);return f*f*(1+B*B/R+A*A/2)+g*g*B*B*(1+R)/(2*R)+f*g*A*B};
for(const [A,B] of [[1.5,.8],[1,1.3]]) console.log('A,B',A,B,'McClish param',V(A,B,2),'swapped (A/B,1/B)',V(A/B,1/B,2));
const q=(mu,s,n)=>[...Array(n)].map((_,i)=>mu+s*r.qnorm((i+.5)/n));
const g=[...Array(8000).fill(0),...Array(4000).fill(1)];
for(const [A,B] of [[1,1.3],[1,3],[2,.4]]){const c=r.roc(g,[...q(0,B,8000),...q(A,1,4000)],{direction:'<'});
 // MC
 r.setSeed(1);const v=[];for(let it=0;it<3000;it++){const k=r.rnorm(800,{mean:0,sd:B}),cs=r.rnorm(400,{mean:A,sd:1});const s1=r.sd(cs),Ah=(r.mean(cs)-r.mean(k))/s1,Bh=r.sd(k)/s1;v.push(r.pnorm(Ah/Math.sqrt(1+Bh*Bh)))}
 console.log(A,B,'MC',r.variance(v)*400,'covRoc self',r.covRoc(c,c,{method:'obuchowski'}).value*4000,'theory',V(A,B,2),'varRoc',r.varRoc(c,{method:'obuchowski'}).value*4000)}
