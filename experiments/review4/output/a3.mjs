import {N,O,t,both} from './h.mjs';
const F=(name,g,fo={})=>both(name,L=>L.format(g(L),fo));
const T=[5,8,12,12.5,20,3,7,15,9,11,2,6,14,17],S=[1,0,1,1,0,1,1,1,0,1,1,1,1,1],a=[1,2,1,3,2,5,4,2,1,2,6,3,2,2],g=[0,1,0,1,0,1,0,1,0,1,0,1,0,1].map(v=>'g'+v);
const id=T.map((_,i)=>i>>1), d={T,S,a,g,id};
F('cox form',L=>L.coxph('Surv(T,S)~a+g',d,{ties:'breslow'}));
both('cox form R',L=>L.report(L.coxph('Surv(T,S)~a+g',d,{ties:'breslow'})));
F('cox robust',L=>L.coxph('Surv(T,S)~a+g+cluster(id)',d));
const nd={a:[1,4,2],g:['g0','g1','g1']};
for(const [n,f] of [['nostrata','Surv(T,S)~a+g'],['strata','Surv(T,S)~a+strata(g)']]){
 for(const nn of [nd,{a:[3],g:['g1']},undefined]){
 F('sfc '+n+JSON.stringify(nn),L=>L.survfitCoxph(L.coxph(f,d),nn?{newdata:nn}:{}));
 const q=N.survfitCoxph(N.coxph(f,d),nn?{newdata:nn}:{});
 console.log('med',JSON.stringify(q.median),JSON.stringify(q.strata),JSON.stringify(q.strataNames));
 // brute medians
 q.surv.forEach((s,c)=>{const st=[...new Set(q.strata??['all'])];for(const z of st){const idx=q.time.map((_,i)=>i).filter(i=>!q.strata||q.strata[i]===z);const k=idx.find(i=>s[i]<=.5);console.log(' brute',c+1,z,k===undefined?'NA':q.time[k])}});
 const p=N.survPlotData(q); console.log([...new Set(p.layers.steps.map(r=>r.group))].join('|'));
 const tb=t(()=>N.survTableData(q,{times:[0,6,12]}).layers.rows.map(r=>[r.group,r.x,r.nRisk,+r.surv.toFixed(4),r.cumEvent].join(' '))); console.log(tb);
 }}
