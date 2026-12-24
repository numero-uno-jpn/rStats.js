import {N,M,O,rng,crit,gmin,tr} from './lib.mjs';
// unbounded ML: z in different units
const u=rng(5);const st={};
for(let it=0;it<150;it++){const G=6+u.i(4),n=G+1;const g=Array.from({length:n},(_,i)=>i<G?i:u.i(G));const x=g.map(()=>u.n()*3+5),y=g.map(q=>u.n()+x[0]);
 for(const [nm,D,L] of [['new',N],['mid',M],['old',O]].map(a=>[a[0],a[1]]))for(const [k,fo] of [['int','y~x+(1|g)'],['slope','y~x+(0+x|g)']])for(const un of [1,1e-4,1e3,1e5]){if(k=='int'&&un!=1&&nm!='new')continue;
  const r=tr(()=>D.lmer(fo,{y,x:x.map(v=>v*un),g:g.map(String)},{REML:false}));const key=[nm,k,un,r.err?r.err.slice(6,40):'FIT'].join();st[key]=(st[key]||0)+1}}
console.log(st)
