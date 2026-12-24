import {N,M,O,rng,tr,crit,gmin} from './lib.mjs';
const t0=Date.now(),st={},inc=k=>st[k]=(st[k]||0)+1;const S=+process.argv[2];let sh=0;const Q=3.841458820694124;
for(const it of [36,61,79]){const u=rng(S*1e6+it);const G=3+u.i(5),n=G+3+u.i(12);const g=Array.from({length:n},(_,i)=>i<G?i:u.i(G));
 const gx=g.map(()=>u.n()*2);const x=g.map(q=>(it%2?gx[q]:0)+u.n()*(u()<.1?8:1)),b0=g.map(()=>u.n()*u.pick([0,1,5]));const y=g.map((q,i)=>b0[q]+x[i]*u.pick([0,1])+u.n()*(u()<.1?6:1));
 const one=y.map(()=>1),d={y,x,g:g.map(String)};const reml=u()<.5;const f=tr(()=>N.lmer('y~x+(1|g)',d,{REML:reml}));if(f.err)continue;
 const ci=tr(()=>N.confintLmer(f)),co=tr(()=>O.confintLmer(O.lmer('y~x+(1|g)',d,{REML:reml})));if(ci.err){inc('cierr '+ci.err.slice(0,50));continue}
 const X=x.map(v=>[1,v]);const c=crit(y,X,one,g,one,false);const m=gmin(c);if(m.edge){inc('unb');continue}inc('all');
 // profile of slope
 const pb=v=>{const e=gmin(crit(y.map((a,i)=>a-v*x[i]),x.map(()=>[1]),one,g,one,false));return e.f};
 // profile over (sd,sigma): full deviance: ld + n log(2pi s2)+ prss/s2. prss from crit: c=ld+n(1+log(2pi prss/n))
 const ldt=th=>{let s=0;for(const q of new Set(g))s+=Math.log1p(th*th*g.filter(a=>a===q).length);return s};
 const prss=th=>n/(2*Math.PI)*Math.exp((c(th)-ldt(th))/n-1);
 const D=(sd,sg)=>ldt(sd/sg)+n*Math.log(2*Math.PI*sg*sg)+prss(sd/sg)/(sg*sg);
 const gm=(h)=>{let b=Infinity,k0=0;const K=300;const F=k=>h(10**(-4+8*k/K));for(let k=0;k<=K;k++){const v=F(k);if(v<b){b=v;k0=k}}let a=k0-1,z=k0+1;for(let i=0;i<50;i++){const p=a+(z-a)*.382,q=a+(z-a)*.618;if(F(p)<F(q))z=q;else a=p}return Math.min(b,F((a+z)/2))};
 const pS=sg=>Math.min(gm(t=>D(t*sg,sg)),D(0,sg)),pD=sd=>gm(t=>D(sd,sd*t));
 {const rt=(a,b)=>{for(let i=0;i<60;i++){const z=(a+b)/2;if(pb(z)-m.f<Q)a=z;else b=z}return a};const e0=(ci.lower[3]+ci.upper[3])/2;console.log(it,JSON.stringify(d),'reml',reml,'new',ci.lower[3],ci.upper[3],'right',rt(e0,e0-20),rt(e0,e0+20),'minML',m.f,N.lmer('y~x+(1|g)',d,{REML:false}).deviance);console.log(Array.from({length:13},(_,i)=>{const v=ci.lower[3]+(i-6)*.02;return v.toFixed(3)+':'+(pb(v)-m.f).toFixed(3)}).join(' '))}
 const row=[pD,pS,null,pb];
 for(const k of [0,1,3])for(const side of ['lower','upper']){const L=ci[side][k],Lo=co.err?NaN:co[side][k];const bad=w=>{if(sh++<14)console.log(w,it,k,side,'n',n,G,reml,'new',L,'old',Lo,'prof-min-Q',Number.isFinite(L)?row[k](L)-m.f-Q:'','at old',Number.isFinite(Lo)?row[k](Lo)-m.f-Q:'','theta',f.theta,'mltheta',m.theta)};
  if(Number.isNaN(L)){inc('NaN limit '+k);bad('NaN');continue}
  if(!Number.isFinite(L)||(L===0&&side==='lower'))continue;
  const e=row[k](L)-m.f-Q;if(Math.abs(e)>1e-3){inc('limit wrong '+k+side);bad('WR')}else inc('ok');
  // nearest crossing?
 }}
console.log(st)
