import {N,O,M,rng,nor} from "./u.mjs";
const r=rng(99),tab=[];for(const n of [30,100])for(const sh of [.3,.45,.55,.65,.75]){let nf=0,b=[0,0,0],se=[0,0,0],cnt=0;for(let q=0;q<60;q++){const x=Array.from({length:n},()=>r()<sh?40:20+Math.floor(r()*50)),y=x.map(v=>20+.1*v+.6*nor(r));const lo=Math.min(...x),hi=Math.max(...x),g=Array.from({length:80},(_,i)=>lo+(hi-lo)*i/79);nf++;cnt+=80;
 [N,M,O].forEach((L,i)=>{const p=L.predictLoess(L.loess(x,y),g).fit.map((v,a)=>v-(20+.1*g[a]));const m=Math.max(...p.map(Math.abs));if(m>3)b[i]++;p.forEach(v=>se[i]+=v*v)})}
 tab.push({n,share:sh,fits:nf,'>5sd new':b[0],mid:b[1],old:b[2],rmsN:Math.sqrt(se[0]/cnt).toFixed(2),rmsM:Math.sqrt(se[1]/cnt).toFixed(2),rmsO:Math.sqrt(se[2]/cnt).toFixed(2)})}
console.table(tab);
