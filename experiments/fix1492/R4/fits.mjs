// estimate = maximum, new and before. args: from to secs trend(0/1) combos
import {best,rng,Model} from './own.mjs';import {problem,comps} from './gen.mjs';
const L={new:await import(process.env.NOW),bef:await import(process.env.BEFORE)};for(const k in L)L[k].setWarningHandler?.(()=>{});
const [,,a,b,secs,trend,...cs]=process.argv;const t0=Date.now(),J=x=>JSON.stringify(x,(k,v)=>typeof v==='number'?+v.toPrecision(5):v);let n=0,bad={},warned=0,mx=0;const T={new:0,bef:0,own:0},slow=[];
const combos=cs.map(c=>c.split('+'));
for(let s=+a;s<+b&&Date.now()-t0<secs*1e3;s++){const st=combos[s%combos.length];const P=problem(s,st);
 if(+trend){P.y=P.y.map((v,i)=>+(v*.5+.15*P.data.x[i]).toFixed(3));P.model.y=P.y;P.total*=4;}
 P.model.cap=1e4*P.total;const r={};
 for(const v of process.env.ONLY?['new']:s%2?['new','bef']:['bef','new']){const t=Date.now();try{const f=L[v].rmaMv(P.y,P.V,P.opts);r[v]={f,ll:f['fit.stats'][f.method].ll,c:comps(P,f)};r[v].x=P.model.ll.call(Object.assign(Object.create(Model.prototype),P.model,{cap:0}),r[v].c);}catch(e){r[v]={err:e.message,ll:-Infinity};}const d=Date.now()-t;T[v]+=d;r[v].t=d;}
 if(!process.env.ONLY&&r.new.t>3*r.bef.t+300)slow.push([s,r.bef.t,r.new.t]);
 if(process.env.ONLY)r.bef={ll:NaN,t:1e9};const t=Date.now(),B=best(P.model,null,P.total,P.R);T.own+=Date.now()-t;n++;
 const c=st.join('+');const w=r.new.f?.warnings.some(z=>/flat or still/.test(z));if(w)warned++;const realbef=r.bef.c&&r.bef.c.every(z=>z.v.every(q=>q<1e6*P.total));
 mx=Math.max(mx,Math.abs(r.new.ll-r.new.x));
 if(r.new.err||r.new.ll<B.ll-1e-5||(realbef&&Math.abs(r.new.ll-r.bef.ll)>1e-6)||Math.abs(r.new.ll-r.new.x)>1e-6){bad[c]=(bad[c]??0)+1;console.log(s,c,P.opts.method,'k',P.k,w?'WARN':'','own-new',(B.ll-r.new.ll).toFixed(6),'bef-new',(r.bef.ll-r.new.ll).toFixed(6),'rep-exact',(r.new.ll-r.new.x).toExponential(1),r.new.err??'','new',J(r.new.c),'bef',J(r.bef.c),'own',J(B.c));}}
console.log('n',n,'warned',warned,'bad',JSON.stringify(bad),JSON.stringify(T),'max rep-exact',mx.toExponential(1),'slow',JSON.stringify(slow));
