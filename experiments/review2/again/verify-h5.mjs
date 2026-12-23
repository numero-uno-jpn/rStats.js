const m=await import(process.argv[2]??"../stage1/lib/rstats.mjs");
const T=(k,f)=>{try{console.log(k,JSON.stringify(f()))}catch(e){console.log(k,"ERR",e.message.slice(0,140))}};
T("F1 ICC missing",()=>{const r=m.ICC([[11,12,13],[21,22,23],[31,32,33],[41,NaN,43],[51,52,53],[61,62,64]]);const {summary,dataUsage,...o}=r;return o});
T("F1 ICC complete",()=>{const r=m.ICC([[11,12,13],[21,22,23],[31,32,33],[41,42,43],[51,52,53],[61,62,64]]);const {summary,dataUsage,...o}=r;return o});
const x=[5.2,5.6,5.1,7.9,8.4,6.1],y=[5,5.9,5.4,7.2,7.8,6.3];T("F2",()=>{const r=m.blandAltmanRepeated(x,y,[1,1,2,2,NaN,NaN]);return [r.nSubjects,r.n,r.sd,r.dataUsage]});
m.setSeed(4);const v=m.rnorm(60).map((z,i)=>10+(i%2)+z),l=v.map((_,i)=>i%2);for(const k of [1e-6,1,1e6])T("F3 logistic x"+k,()=>m.auc(m.smoothRoc(m.roc(l,v.map(q=>q*k)),{method:"fitdistr",density:"logistic"})).auc??m.smoothRoc(m.roc(l,v.map(q=>q*k)),{method:"fitdistr",density:"logistic"}).auc);
T("F4",()=>["anova","zou"].map(method=>m.blandAltmanRepeated([5,9,9,5,6,8,8,6],[5,5,5.2,5,5,5.1,5,5],[1,1,2,2,3,3,4,4],{method}).sd));
T("F5",()=>{const r=m.blandAltmanRegression([.1,.2,.3,.4],[.7,.6,.5,.4]);return Object.keys(r)});
T("F6",()=>{const r=m.mcreg([1,2,3,4,10],[1,1,1,1,2],{methodReg:"Deming",methodCi:"jackknife"});return [r.para??r.coefficients,r.warnings]});
