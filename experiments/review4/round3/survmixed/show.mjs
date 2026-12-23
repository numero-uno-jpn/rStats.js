import {N,M,O,rng,crit,gmin,tr} from './lib.mjs';
const t0=Date.now();const stat={};const inc=(k)=>stat[k]=(stat[k]||0)+1;let shown=0;
const S=+process.argv[2]||1;
for(const it of (process.argv[3]||"").split(",").map(Number)){const u=rng(S*1000003+it);
 const G=2+u.i(7);const n=Math.max(G+1,4+u.i(16));const g=Array.from({length:n},(_,i)=>i<G?i:u.i(G));
 const kind=u.pick(['1','x','cent']);const p=u.i(4);const conf=u();
 const gb=Array.from({length:G},()=>u.n()*u.pick([0,1,10]));const gx=Array.from({length:G},()=>u.n()*3);
 const ox=u.pick([0,0,10,1000]),ux=u.pick([1,1,1e-4,1e4]),oy=u.pick([0,0,1e6]);
 const xs=Array.from({length:p},(_,j)=>g.map(q=>ox+ux*((conf<.3?gx[q]:0)+(conf<.15?0.05:1)*u.n()*(u()<.1?20:1))));
 if(p>1&&u()<.2)xs[1]=xs[0].map(v=>v+ux*1e-3*u.n());
 const useW=u()<.3,useO=u()<.2;const w=g.map(()=>useW?u.pick([.1,1,2,30]):1),off=g.map(()=>useO?u.n()*3:0);
 const zx=g.map((_, i)=>kind==='x'?(p?xs[0][i]:u.n()):1);
 const y=g.map((q,i)=>oy+gb[q]*zx[i]/(kind==='x'&&p?ux:1)+xs.reduce((s,x)=>s+(x[i]-ox)/ux*u.pick([0,1]),0)+u.n()*(u()<.1?8:1)+off[i]);
 const d={y,g:g.map(q=>'g'+q),z:zx,w,off};xs.forEach((x,j)=>d['x'+j]=x);
 const fo=`y~1${xs.map((_,j)=>'+x'+j).join('')}+(${kind==='x'?'0+z':'1'}|g)`;const reml=u()<.5;
 const opt={REML:reml,...(useW?{weights:w}:{}),...(useO?{offset:off}:{})};
 if(n-p-1<2)continue;
 const f=tr(()=>N.lmer(fo,d,opt)),mi=tr(()=>M.lmer(fo,d,opt)),ol=tr(()=>O.lmer(fo,d,opt));
 if(!f.err&&f.fixef.length<p+1)continue;const X=y.map((_,i)=>[1,...xs.map(x=>x[i]-x[0])]);const c=crit(y,X,zx,g,w,reml,off);
 const zs=Math.sqrt(zx.reduce((s,v)=>s+v*v,0)/n);const b=gmin(c,1/zs);console.log(it,fo,'n',n,'G',G,'reml',reml,useW,useO,ox,ux,oy,'new',f.err??[f.theta,reml?f.REMLcrit:f.deviance,f.messages,f.warnings],'mid',mi.err??[mi.theta,mi.REMLcrit,mi.deviance],'old',ol.err??[ol.theta,ol.REMLcrit,ol.deviance],b,[0,.1,1,3,10,100,1e3,1e4,1e5,1e6].map(v=>+c(v/zs).toFixed(4)).join(' '));if(process.argv[4])console.log(JSON.stringify(d));
 inc('all');
 if(f.err){inc(f.err.slice(0,60));const large=[1e4,1e6].map(v=>c(v/zs));if(!b.edge){inc('ERR-with-min');if(shown++<4)console.log('ERR',S,it,fo,n,G,f.err,'old',ol.err??ol.logLik,'brute',b,large)}continue}
 const v=reml?f.REMLcrit:f.deviance;
 if(b.edge){inc("edge-but-fit");if(v>b.f+1e-3&&(inc("edge-lower-elsewhere"),shown++<6))console.log('edge',it,fo,f.theta,v,b);continue}
 if(v>b.f+1e-5*Math.max(1,Math.abs(b.f)/100)){inc('NOTGLOBAL');if(shown++<8)console.log('NG',S,it,fo,'n',n,'G',G,reml,useW,useO,'ox',ox,ux,oy,f.theta,v,b,'mid',mi.err??(reml?mi.REMLcrit:mi.deviance),'old',ol.err??(reml?ol.REMLcrit:ol.deviance))}
 if(v<b.f-1e-4){inc('BELOW');if(shown++<8)console.log('below',it,fo,ox,ux,oy,f.theta,v,b)}
 if(ol.err)inc('olderr');else{const vo=reml?ol.REMLcrit:ol.deviance;if(vo>b.f+1e-5)inc('old not global');if(Math.abs(vo-v)<1e-6&&ol.coefTable.stdError.some((s,i)=>Math.abs(s/f.coefTable.stdError[i]-1)>1e-4)){inc('SE differ');}}
 if(!mi.err){const vo=reml?mi.REMLcrit:mi.deviance;if(vo>b.f+1e-5)inc('mid not global')}
}

