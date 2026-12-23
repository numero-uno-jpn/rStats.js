import * as N from '../lib/new.mjs'; import * as O from '../lib/old.mjs';
const t=f=>{try{return f()}catch(e){return e.message}};
// A1
for(const L of [N,O]){const w=L.powerAnovaTest({groups:3,n:40,betweenVar:4e-6,withinVar:null,power:.8}).withinVar;console.log('A1',w,L.powerAnovaTest({groups:3,n:40,betweenVar:4e-6,withinVar:w}).power,'mm:',L.powerAnovaTest({groups:3,n:40,betweenVar:4,withinVar:null,power:.8}).withinVar);
const s=L.powerTTest({n:1000,delta:1e-5,sd:null,power:.9}).sd;console.log('A1 t',s,L.powerTTest({n:1000,delta:1e-5,sd:s}).power,L.powerTTest({n:1000,delta:1,sd:null,power:.9}).sd)}
// A2
for(const L of [N,O]){const r=L.roc({controls:[-2.4,4.5,-6.3,-1.8,-5.5],cases:[.4,-.3,-.4,0,.7,.3]},{direction:'<'}),q=L.roc({controls:[-.6,-.6,1.1,-.1,-2.2,-.2,-1.1],cases:[3,1.2,-7.1]},{direction:'<'});
console.log('A2',q.sensitivities.join(),t(()=>L.smoothRoc(q).auc),t(()=>L.smoothRoc(r).auc),t(()=>L.varRoc(q,{method:'obuchowski'}).value),t(()=>L.varRoc(r,{method:'obuchowski'}).value));
const e=L.roc({controls:[1,2,3],cases:[0,5,6]},{direction:'<'});console.log('   exact flat',e.sensitivities.join(),t(()=>L.smoothRoc(e).auc))}
// A3
for(const L of [N,O])console.log('A3',t(()=>L.powerStratify(200,1.25,[.17,.17,.17,.17,.17,.17],Array(6).fill(.5),.6,Array(6).fill(.4))),t(()=>L.powerStratify(200,1.25,Array(6).fill(1/6),Array(6).fill(.5),.6,Array(6).fill(.4))));
// A4
for(const lev of [1.9e-4,2.5e-4]){const p=N.powerTTest({n:60,delta:.6,sigLevel:lev}).power,s=N.powerTTest({n:60,delta:.6,sigLevel:null,power:p}).sigLevel;console.log('A4',lev,p,s,N.powerTTest({n:60,delta:.6,sigLevel:s}).power)}
for(const v of [5000,100000]){const f=N.pwrF2Test({u:3,v,power:.8}).f2;console.log('A5',v,f,N.pwrF2Test({u:3,v,f2:f}).power)}
