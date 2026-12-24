import {N,O,t,both,rng} from './h.mjs';
const J=JSON.stringify;const rd=k=>typeof k==='number'?+k.toPrecision(5):k;const S=o=>J(o,(k,v)=>rd(v));
const f=(n,g)=>both(n,L=>S(g(L)));
// predictionBand
const d={y:[3,5,4,8,9,12,11,15],'body weight':[1,2,3,4,5,6,7,8.5],age:[30,20,25,40,35,28,33,31],g:['a','b','a','b','a','b','a','b'],log:[9,9,9,9,9,9,9,9.5]};
const X=(L,form,nd)=>L.predictionBandData(L.lm(form,d),nd).layers.band.map(r=>[r.x,r.fit]);
f('bt',L=>X(L,'y~`body weight`+age',{age:[30,31],'body weight':[2,4]}));
f('bt2',L=>X(L,'y~`body weight`',{age:[30,31],'body weight':[2,4]}));
f('log',L=>X(L,'y~log(age)',{log:[1,2],age:[30,40]}));
f('poly',L=>X(L,'y~poly(age,2)',{poly:[1,2],age:[30,40]}));
f('I',L=>X(L,'y~I(age^2)+g',{I:[1,2],g:['a','b'],age:[30,40]}));
f('off',L=>X(L,'y~offset(log)+age',{log:[1,2],age:[30,40]}));
f('num mat',L=>L.predictionBandData(L.lm(d.y,d.age),[25,30]).layers.band.map(r=>[r.x,r.fit]));
f('null',L=>X(L,'y~age',{age:[30,null]}));
// biplot
const pc=L=>L.prcomp([[1,2,3],[2,1,5],[3,5,1],[4,4,4],[6,5,8]],{rank:2});
f('biplot rank',L=>L.biplotData(pc(L)).layers);
f('biplot full',L=>L.biplotData(L.prcomp([[1,2,3],[2,1,5],[3,5,1],[4,4,4],[6,5,8]])).layers);
// boxplot
f('box arr',L=>L.boxplotData([[1,2,3],[4,5,6]]));
f('box nul',L=>L.boxplotData({a:[1,2,null,4],b:[]}).layers);
// forests
const M={ai:[4,6,3,0,1],bi:[119,300,228,0,50],ci:[11,29,11,0,0],di:[128,274,209,0,60]};
for(const o of [{measure:'OR'},{measure:'OR',slab:['a','b','c','d','e']},{measure:'RR',add:[.5,.5],to:['only0','if0all']},{measure:'OR',add:[.5,.5],to:['all','all']},{measure:'RD'}]) {
 f('mh '+J(o),L=>{const q=L.forestPlotData(L.rmaMh({...M,...o}));return [q.layers.studies.map(s=>[s.label,s.estimate,s.weight]),q.layers.pooled??q.layers]});
}
f('mh labels',L=>L.forestPlotData(L.rmaMh({measure:'OR',...M}),{labels:['v','w','x','y','z']}).layers.studies.map(s=>s.label));
f('peto',L=>L.forestPlotData(L.rmaPeto(M)).layers.studies.map(s=>[s.label,s.estimate,s.weight]));
f('irr',L=>L.forestPlotData(L.rmaMh({measure:'IRR',x1i:[3,0,5],t1i:[100,50,80],x2i:[6,2,4],t2i:[110,60,75],add:[.5,.5],to:['only0','only0']})).layers.studies.map(s=>[s.label,s.estimate,s.weight]));
f('mv',L=>L.forestPlotData(L.rmaMv([.1,NaN,.3,.5],[.1,.1,.2,.1],{random:'~1|id',data:{id:[1,2,3,4]}})).layers.studies.map(s=>[s.label,s.estimate,s.weight]));
f('mv slab',L=>L.forestPlotData(L.rmaMv([.1,NaN,.3,.5],[.1,.1,.2,.1],{random:'~1|id',data:{id:[1,2,3,4]},slab:['p','q','r','s']})).layers.studies.map(s=>[s.label,s.estimate,s.weight]));
f('rma na',L=>L.forestPlotData(L.rma([.1,NaN,.3,.5],[.1,.1,.2,.1])).layers.studies.map(s=>[s.label,s.estimate,s.weight]));
f('rma FE 90',L=>L.forestPlotData(L.rma([.1,.2,.3,.5],[.1,.1,.2,.1],{method:'EE',level:90})).layers);
f('metabin na',L=>L.forestPlotData(L.metabin([4,0,3],[120,20,100],[8,0,9],[130,22,99],{studlab:['A','B','C'],level:.9})).layers);
f('metagen na',L=>L.forestPlotData(L.metagen([.1,NaN,.3],[.1,.2,.2],{studlab:['A','B','C']})).layers.studies.map(s=>[s.label,s.estimate,s.lower,s.weight]));
f('funnel lvl',L=>L.funnelPlotData(L.metagen([.1,.2,.3],[.1,.2,.2],{level:.8}),{n:2}).layers);
f('glmm',L=>L.forestPlotData(L.rmaGlmm({measure:'OR',ai:[4,6,3,0],bi:[119,300,228,0],ci:[11,29,11,0],di:[128,274,209,0]})).layers.studies.map(s=>[s.label,s.estimate,s.weight]));
