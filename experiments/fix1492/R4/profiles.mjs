// limits and profile points against refits. args: from to secs trend combos
import {problem,comps,freeComps} from './gen.mjs';
const N=await import(process.env.NOW);N.setWarningHandler?.(()=>{});
const [,,a,b,secs,trend,...cs]=process.argv;const t0=Date.now();const combos=cs.map(c=>c.split('+'));const C=1.920729410347062;let n=0,lim=0,inf=0,pts=0,badL=0,badP=0,tm=0,slow=[];
for(let s=+a;s<+b&&Date.now()-t0<secs*1e3;s++){const st=combos[s%combos.length];const P=problem(s,st);if(+trend)P.y=P.y.map((v,i)=>+(v*.5+.15*P.data.x[i]).toFixed(3));
 const f=N.rmaMv(P.y,P.V,P.opts),m=f['fit.stats'][f.method].ll;n++;
 const names=['sigma2','tau2','rho','gamma2','phi'];const list=names.flatMap(g=>f[g].map((_,j)=>[g,j]).filter(([,j])=>!f.fixed[g][j]));const [g,j]=list[s%7%list.length];
 const at=x=>{const o={...P.opts};const v=f[g].map((z,i)=>i===j?x:null);o[g]=v;return N.rmaMv(P.y,P.V,o)['fit.stats'][f.method].ll-m+C;};
 const t=Date.now();const r=N.confintRmaMv(f,{[g]:j+1}).random[0];const d=Date.now()-t;tm+=d;if(d>4000)slow.push([s,st.join('+'),g,d]);
 const say=(...z)=>console.log(s,st.join('+'),f.method,'k',P.k,g,j+1,'est',f[g][j].toPrecision(4),...z);
 if(m>N.rmaMv(P.y,P.V,P.opts)['fit.stats'][f.method].ll+1e-9)say('??');
 for(const e of ['ci.lb','ci.ub']){lim++;const x=r[e];if(x===Infinity){inf++;const w=[10,100,1e4].map(q=>at(q*Math.max(f[g][j]<1e4?f[g][j]:1,1)));if(w.some(v=>v<-1e-5)){badL++;say(e,x,'beyond',w.map(v=>v.toFixed(5)).join());}}
  else{const v=at(x);const edge=x===0||Math.abs(x)===1||x<0&&g!=='tau2'&&v>0;if(edge?v<-1e-5:Math.abs(v)>1e-4){badL++;say(e,x,'excess',v.toFixed(6));}}}
 if(process.env.PROF){const hi=Math.max(1,3*Math.min(f[g][j],10));const p=N.profileRmaMv(f,{[g]:j+1,...(g==='rho'||g==='phi'?{steps:10}:{xlim:[0,hi],steps:15})});p.x.forEach((x,i)=>{pts++;let v;try{v=at(x)+m-C;}catch{v=NaN;}if(!(p.ll[i]>=v-1e-5)&&!(Number.isNaN(v))){badP++;say('profile at',x,p.ll[i],'fixed fit higher by',(v-p.ll[i]).toFixed(5));}if(p.ll[i]>v+1e-5){badP++;say('profile at',x,'above fixed fit by',(p.ll[i]-v).toFixed(5));}if(p.ll[i]>m+1e-5)say('ABOVE MAX',x,p.ll[i]-m);});}}
console.log('n',n,'limits',lim,'inf',inf,'bad',badL,'points',pts,'bad',badP,'confint ms',tm,'slow',JSON.stringify(slow));
