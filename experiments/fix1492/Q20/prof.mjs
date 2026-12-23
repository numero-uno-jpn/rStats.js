const L=await import(process.argv[2]);import {rng} from '/private/tmp/claude-501/s/026722924481/scratchpad/r20/survmixed/lib.mjs';
const u=rng(3);const mk=(n,G)=>{const g=Array.from({length:n},(_,i)=>u.i(G));const gb=Array.from({length:G},()=>u.n());const x=g.map(()=>u.n()),x2=g.map(()=>u.n());return {y:g.map((q,i)=>gb[q]+x[i]+u.n()),x,x2,g:g.map(String),h:g.map(()=>'h'+u.i(5))}};
const T=(ds,fo)=>{const t=performance.now();for(const d of ds)try{L.lmer(fo,d)}catch{}return performance.now()-t};
const S=Array.from({length:+(process.argv[4]??300)},()=>mk(30,6)),a=[mk(1000,50)],b=[mk(10000,200)];T(S.slice(0,40),'y~x+(x|g)');T(S.slice(0,40),'y~x+(1|g)+(1|h)');
const sets=[['300x30',S],...(process.argv[3]==='all'?[['1000',a],['10000',b]]:[])];
for(const [nm,ds] of sets)console.log(nm,['y~x+(1|g)','y~x+(0+x|g)','y~x+(x|g)','y~x+(1|g)+(1|h)','y~x+x2+(x+x2|g)'].map(f=>f.slice(4)+' '+T(ds,f).toFixed(0)).join('  '));
