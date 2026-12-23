import {N,O,t,both,rng} from './h.mjs';
const S=o=>JSON.stringify(o,(k,v)=>typeof v==='number'?+v.toPrecision(5):v);const f=(n,g)=>both(n,L=>S(g(L)));
const r=rng(11),n=90;const g=Array.from({length:n},(_,i)=>['A','B','C'][i%3]),h=g.map((_,i)=>['u','v'][(i>>1)%2]),x=g.map(()=>+(r()*4).toFixed(2)),dose=x.map((_,i)=>[0,5,10][(i>>2)%3]);
const k=x.map((v,i)=>Math.floor(r()*5+2*(i%3)+v)),o=x.map((v,i)=>String(1+Math.min(2,Math.floor(r()*2+v/3+(i%3)/3)))),T=x.map(()=>+(1+r()*20).toFixed(2)),ST=x.map(()=>+(r()<.7));
const d={g,h,x,k,o,dose,T,ST,z:k.map(v=>v>5?1:0)};
const fit=L=>L.glm('k~g*h',d,{family:'poisson'});
for(const [nm,o2] of [['bias',{type:'response',biasAdjust:true,sigma:.6,by:'h'}]]) for(const L of [N,O]){const q=L.emmeans(fit(L),'g',o2);const a=t(()=>L.emmPlotData(q,{comparisons:true}).layers.means),b=t(()=>L.emmPlotData(q,{comparisons:true,type:'link'}).layers.means);
 if(typeof a==='string'){console.log(a);continue}
 a.forEach((m,i)=>console.log(m.g,m.h,m['the.emmean'].toFixed(5),(Math.exp(b[i]['the.emmean'])*1.18).toFixed(5),'arrows',m.lcmpl?.toFixed(5),(Math.exp(b[i].lcmpl)*1.18).toFixed(5),m.rcmpl?.toFixed(5),(Math.exp(b[i].rcmpl)*1.18).toFixed(5)))}
f('pairs plot',L=>L.emmPlotData(L.pairs(L.emmeans(fit(L),'g',{type:'response',by:'h'}))).layers.means);
f('emmip type',L=>L.emmipData(fit(L),'h~g',{type:'response'}).layers.lines.map(r=>[r.g,r.h,r.yvar]));
// ordinal
f('ord factor(num)',L=>L.ordinalProbData(L.clm('o~factor(dose)+x',d),'dose').layers.curves.slice(0,9));
f('ord x',L=>L.ordinalProbData(L.clm('o~factor(dose)+x+g',d),'x',{n:2}).layers.curves);
f('ord num pred',L=>L.clmPredict(L.clm('o~factor(dose)+x',d),{newdata:{dose:[0,5,10],x:Array(3).fill(d.x.reduce((a,b)=>a+b)/n)},type:'prob'}));
// cox forest
for(const [m,c] of [['Surv(T,ST)~g+x',{}],['Surv(T,ST)~g+x',{contrasts:{g:'contr.sum'}}],['Surv(T,ST)~factor(dose)+h',{}],['Surv(T,ST)~g:h',{}],['Surv(T,ST)~h+strata(g)',{}],['Surv(T,ST)~z+poly(x,2)',{}],['Surv(T,ST)~h+g:x',{}]]) f('cf '+m+S(c),L=>{const q=L.coxph(m,d,c);return [L.coxphForestData(q).layers.rows.map(r=>[r.term,r.level,r.coef,r.n,r.estimate,r.reference]),q.coefNames,q.coefficients.map(Math.exp)]});
// np
f('qcc np',L=>{const q=L.qcc([3,5,4,2,6],{type:'np',sizes:[50,50,50,50,50],newdata:[9,12],newsizes:[100,150]});return [L.qccPlotData(q).layers.limits,q.violations]});
