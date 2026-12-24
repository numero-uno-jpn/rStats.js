import * as N from '../lib/new.mjs';import * as M from '../lib/mid.mjs';import * as O from '../lib/old.mjs';
console.warn=()=>{};
// extreme targets
const rel=(L,f,q,k)=>{try{const r=L[f]({...q,[k]:null});const pp=L[f]({...q,[k]:r[k],power:null}).power;return `${r[k].toPrecision(8)} -> ${pp.toPrecision(8)}`}catch(e){return e.message.slice(0,60)}};
const C=[];
for(const power of [.06,.2,.9999,1-1e-7,1-1e-10])for(const alternative of ['two.sided','one.sided']){
 C.push(['powerTTest',{n:20,delta:1,sd:1,sigLevel:.05,power,alternative},['n','delta','sd','sigLevel']]);
 C.push(['powerTTest',{n:2,delta:1e-6,sd:1e-6,sigLevel:.05,power,alternative},['delta','sd','sigLevel']]);
 C.push(['powerPropTest',{n:50,p1:.5,p2:.75,sigLevel:.05,power,alternative},['n','p1','p2','sigLevel']]);
 C.push(['powerPropTest',{n:1e6,p1:1e-4,p2:2e-4,sigLevel:.05,power,alternative},['n','p1','p2','sigLevel']]);
}
for(const power of [.06,.2,.9999,1-1e-7]){C.push(['powerAnovaTest',{groups:4,n:5,betweenVar:1,withinVar:3,sigLevel:.05,power},['groups','n','betweenVar','withinVar','sigLevel']]);
C.push(['powerAnovaTest',{groups:4,n:5,betweenVar:1e8,withinVar:3e8,sigLevel:.05,power},['groups','n','betweenVar','withinVar','sigLevel']]);
C.push(['pwrAnovaTest',{k:4,n:20,f:.28,sigLevel:.05,power},['k','n','f','sigLevel']]);C.push(['pwrF2Test',{u:4,v:20,f2:.1,sigLevel:.05,power},['u','v','f2','sigLevel']]);C.push(['pwrChisqTest',{df:4,N:20,w:.1,sigLevel:.05,power},['N','w','sigLevel']]);
for(const alternative of ['two.sided','greater','less']){const g=alternative=='less'?-1:1;C.push(['pwrTTest',{n:20,d:.5*g,sigLevel:.05,power,alternative},['n','d','sigLevel']]);C.push(['pwrRTest',{n:20,r:.5*g,sigLevel:.05,power,alternative},['n','r','sigLevel']]);C.push(['pwrPTest',{n:20,h:.5*g,sigLevel:.05,power,alternative},['n','h','sigLevel']]);C.push(['pwrT2nTest',{n1:20,n2:5,d:.5*g,sigLevel:.05,power,alternative},['n1','n2','d','sigLevel']])}}
for(const [f,q,ks] of C)for(const k of ks){const a=rel(N,f,q,k),b=rel(O,f,q,k),m=rel(M,f,q,k);const pp=+a.split('-> ')[1];if(a!==b||!(Math.abs(pp-q.power)<.006*Math.min(q.power,1-q.power)))console.log(f,k,q.power,q.alternative??'',JSON.stringify({...q,power:undefined,sigLevel:undefined,alternative:undefined}),'| N',a,'| O',b,m===a?'':'| M '+m)}
