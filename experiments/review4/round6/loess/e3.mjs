import {N,O,M,direct,dot} from "./u.mjs";
const jump=(t,x,y,op={})=>{const F=[N,M,O].map(L=>L.loess(x,y,op)),p=(i,v)=>[N,M,O][i].predictLoess(F[i],[v]).fit[0];const lo=Math.min(...x),hi=Math.max(...x);console.log('\n'+t,'yrange',Math.min(...y),Math.max(...y));
 [0,1,2].forEach(i=>{let b=[0];for(let q=0;q<2000;q++){const u=lo+(hi-lo)*q/2000,v=lo+(hi-lo)*(q+1)/2000,d=Math.abs(p(i,v)-p(i,u));if(d>b[0])b=[d,u,v]}let[,u,v]=b;for(let s=0;s<40&&v-u>1e-9*(hi-lo);s++){const m=(u+v)/2;if(Math.abs(p(i,m)-p(i,u))>Math.abs(p(i,v)-p(i,m)))v=m;else u=m}
 const D=[u,v].map(q=>direct(x,x.map(()=>1),q,op.span??.75,op.degree??2));console.log(['new','mid','old'][i],'largest step/2000',b[0].toFixed(3),'at',u,'bisected: ',p(i,u).toFixed(3),'->',p(i,v).toFixed(3),'dx',(v-u).toExponential(1),'direct',D.map(d=>d&&dot(d.row,y).toFixed(2)+' g='+d.growth.toExponential(1)+d.full).join(' | '))})};
jump('one outlier',[1,2,3,4,5,6,7,8,9,60],[1.3,1.8,3.4,3.7,5.2,6.4,6.6,8.3,8.8,40]);
jump('logdose',[.01,.01,.1,.1,1,1,10,10,100,100],[5.1,4.8,5.9,6.3,7.2,6.9,8.4,7.8,9.1,8.7]);
jump('zero inflated',[0,0,0,0,0,0,0,0,0,0,12,12,13,23,84],[10.2,9.4,11,10.1,9.7,10.6,9.9,10.4,9.1,10.3,12,11.6,12.4,13.8,12.9]);
jump('income count',[0,0,1,1,1,1,1,1,2,3,5,6,8,8,107],[10,10.9,9.6,10.4,11.2,10.1,9.8,10.7,11,11.4,10.9,12,12.3,11.7,14]);
jump('two groups',[-1.2,-.95,-.83,.5,1.6,19.2,19.3,19.35,19.6,19.8,19.83,20.2,20.9,20.95,21.3],[10,9.4,10.8,11,10.3,12.1,11.8,12.9,12,11.6,12.7,12.2,11.9,12.8,12.4]);
jump('age40',[58,57,40,40,40,40,40,40,40,33,57,62,40,40,23,40,40,40,54,40],[26.3,25,24.3,23.8,24.6,23.1,24.1,24.4,23.7,24.1,25.6,25.6,24.2,23.5,23,24,23.6,24.9,24.6,24.35]);
