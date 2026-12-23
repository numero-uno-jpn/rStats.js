import * as N from '../lib/new.mjs';
const y=[2.8649944514844066,-1.5844456566437497,2.9645095494391462,4.902423168027899,1.023306355330141,4.504777348953714,1.4289590580504576,3.8078366740144696,3.1961039934298974,2.9129079642808953],g=["a","a","a","b","a","b","b","a","a","b"];
const t=.3;const rho=(r,t)=>r*(t-(r<0?1:0));
const V=b=>{const z=y.map((v,i)=>v-(g[i]==='b'?b:0));return Math.min(...z.map(a=>z.reduce((s,v)=>s+rho(v-a,t),0)))};
const xt=2.4,sc=Math.sqrt(t*(1-t)*xt),c=N.qt(.9,8);console.log('crit slope',c*sc);
const v=[...new Set(y.flatMap((a,i)=>y.flatMap((b,j)=>g[i]==='b'&&g[j]==='a'?[a-b]:[])))].sort((a,b)=>a-b);
let last=null;for(let i=0;i<v.length;i++){const nx=v[i+1]??v[i]+1;const s=(V(nx)-V(v[i]))/(nx-v[i]);if(last===null||Math.abs(s-last)>1e-9)console.log(v[i],'T after',s/sc,'crit',c);last=s}
const f=N.rq('y ~ g',{y,g},{tau:t});const s=N.rqSummary(f,{se:'rank',level:.8});console.log(s.coefficients[1]);
