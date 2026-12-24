import {N,O,t,both,rng} from './h.mjs';
const F=(n,g,op={})=>both(n,L=>L.format(g(L),op));
F('csv',L=>L.readCsv('p,warnings,_id,naAction,names,stdError,stdErr\n0.00001,1,2,3,a,5,5\n0.2,1,2,3,b,5,5\n',{checkNames:false}).data);
F('csv r',L=>L.readCsv('p,warnings\n0.00001,1\n0.2,1\n',{checkNames:false}));
for(const pr of [1,.99999,.00009999,.0001,5e-324,0,NaN]) F('p '+pr,L=>({method:'M',statistic:1,statisticName:'z',pValue:pr,warnings:[]}));
for(const pr of [1,.9996,.0005,.001,.00099999,.0499,.0496,.045]) console.log(pr,t(()=>N.report({method:'M',statistic:-.001,statisticName:'z',pValue:pr})),t(()=>N.report({method:'M',statistic:1,statisticName:'z',pValue:pr},{pDigits:2})));
for(const l of [.95,.975,.999,.99999,.9999999,.9973002,.961181640625,.99996,1-1e-13,.5,.05,.123456,0.8999999999999999]) console.log(l,N.format({method:'M',statistic:1,statisticName:'z',pValue:.5,confInt:[1,2],confLevel:l}).split('\n').find(s=>/percent/.test(s)));
const m=(L,o)=>L.metainc([4,0,3],[120,20,100],[8,1,9],[130,22,99],{...o});
F('metainc',L=>m(L,{sm:'IRR'}));F('metacor',L=>L.metacor([.3,.5,.2],[20,30,40]));F('metarate',L=>L.metarate([4,5,3],[120,20,100]));F('metacont ROM',L=>L.metacont([20,30],[5,6],[1,1.2],[22,28],[4,5],[1,1.1],{sm:'ROM'}));
for(const p of ['common','random']) {both('rep inc',L=>L.report(m(L,{sm:'IRR'}),{pooled:p}));both('rep cor',L=>L.report(L.metacor([.3,.5,.2],[20,30,40]),{pooled:p}));both('rep rate',L=>L.report(L.metarate([4,5,3],[120,20,100]),{pooled:p}));}
const yi=[.1,.3,-.2,.5,.4,.05,.6,.2],vi=[.02,.05,.04,.03,.06,.02,.05,.03];
F('mv t',L=>L.rmaMv(yi,vi,{random:'~1|id',mods:'~x',test:'t',data:{id:[1,1,2,2,3,3,4,4],x:[1,2,1,3,2,4,5,1]}}));
F('robust',L=>L.robustRma(L.rma(yi,vi),[1,1,2,2,3,3,4,4]));
