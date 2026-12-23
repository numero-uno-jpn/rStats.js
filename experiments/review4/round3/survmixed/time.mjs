import {N,M,O,rng} from './lib.mjs';
const u=rng(3);const mk=(n,G,mode)=>{const g=Array.from({length:n},(_,i)=>u.i(G));const gb=Array.from({length:G},()=>u.n());const x=g.map(()=>u.n()),x2=g.map(()=>u.n());return {y:g.map((q,i)=>gb[q]+x[i]+u.n()),x,x2,g:g.map(String),h:g.map(()=>'h'+u.i(5)),w:g.map(()=>.5+u())}};
const T=(D,ds,fo,o)=>{const t=performance.now();for(const d of ds)try{D.lmer(fo,d,typeof o=='function'?o(d):o)}catch{}return performance.now()-t};
const w=d=>({weights:d.w});
const S30=Array.from({length:300},()=>mk(30,6)),a=[mk(1000,50)],b=[mk(10000,200)],c=[mk(10000,3000)];
T(O,S30,'y~x+(1|g)');T(N,S30,'y~x+(1|g)');T(M,S30,'y~x+(1|g)');
for(const [nm,ds] of [['300x30',S30],['1000',a],['10000/200',b],['10000/3000',c]])for(const [fo,o,l] of [['y~x+(1|g)',{},''],['y~x+(1|g)',w,'w'],['y~x+(0+x|g)',{},''],['y~x+(x|g)',{},''],['y~x+(1|g)+(1|h)',{},''],['y~x+x2+(x+x2|g)',{},'']]){if(nm=='10000/3000'&&/x2/.test(fo))continue;
 const r=[O,M,N].map(D=>T(D,ds,fo,o).toFixed(0));console.log(nm,fo,l,'old mid new ms',r.join(' '))}
