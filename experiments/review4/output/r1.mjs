import {N,O,t,both} from './h.mjs';
both('fisher noCI',L=>L.report(L.fisherTest([[8,2],[3,9]],{alternative:'greater',confInt:false})));
both('fisher noCI F',L=>L.format(L.fisherTest([[8,2],[3,9]],{alternative:'greater',confInt:false})));
const msgs=["Offset term ignored","the jackknife standard errors and intervals are not defined: without one of the points the regression is not defined","the profile found a higher likelihood than at the estimates: the fit had not converged, and the profile and its intervals are not to be relied on","var has infinite values, omitted in finding classes","no observation has a positive weight near some points: their fitted values are NaN","cannot compute Monte Carlo permutation distribution in free1way","the between-subject variance of the differences is negative: 0 in components; the sd of method \"zou\" keeps it"];
const loc=['Ja','Zh','Ko','De','Es','Fr','Pt'].map(k=>N['locale'+k]());
for(const m of msgs) console.log(loc.map(l=>N.translateWarning(m,l)===m?'!!SAME '+l.tag:'ok').join(' '));
// numbers same in every locale
const x=[5.1,4.8,6.2,5.9,5.5,6.8,4.9,5.3],y=[5,5.2,6.1,5.5,5.7,6.1,5.2,5.6];
const objs={less:N.tTest(x,y,{alternative:'less'}),kend:N.corTest(x,y,{method:'kendall',alternative:'greater'}),tost:N.tost(x,y,{epsilon:1}),rma:N.rma([.1,.3,-.2,.5,.4],[.02,.05,.04,.03,.06],{test:'knha',mods:[1,2,3,4,6]}),mb:N.metabin([4,0,3],[120,20,100],[8,0,9],[130,22,99]),rho:N.survdiff(x,[1,1,0,1,1,1,1,1],[1,1,2,2,1,2,1,2],{rho:.5}),ci:N.wilcoxTest(x,y,{alternative:'less',confInt:true})};
for(const [k,o] of Object.entries(objs)){const base=(N.format(o).match(/\d[\d.e-]*/g)||[]).sort().join();for(const l of loc){const f=N.format(o,{locale:l});const b=(f.match(/\d[\d.e-]*/g)||[]).sort().join();if(b!==base)console.log(k,l.tag,'digits differ',base.slice(-60),b.slice(-60));
  console.log(k,l.tag,'|',t(()=>N.report(o,{locale:l})).slice(0,150),'|',f.split('\n').filter(s=>/less|alternativ|対立|备择|대립|F\(|event|イベント|事件|사건|Ereig|événe|evento/i.test(s)).join(' // ').slice(0,260))}}
console.log(N.format(objs.mb).split('\n').slice(-1)[0]);
