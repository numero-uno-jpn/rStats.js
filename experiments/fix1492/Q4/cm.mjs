import{u,z,seed,rel}from'./util.mjs';import * as N from './now.mjs';import * as W from '../r5/lib/new.mjs';import * as M from '../r5/lib/mid.mjs';
const [,,sd,cnt,cmpNew]=process.argv;seed(+sd);let c={n:0,sameNew:0,sameMid:0,maxNew:0,errN:{},tn:0,tm:0,tw:0};const worst=[];
for(let q=0;q<+cnt;q++){const k=3+Math.floor(u()*10),tau=[0,.3,.7,1,1.6,2.5][Math.floor(u()*6)],mu=2*z()*.5,big=[20,60,300][q%3],p=[.02,.1,.3][Math.floor(u()*3)];const d={ai:[],n1i:[],ci:[],n2i:[]},x=[];
for(let i=0;i<k;i++){const n1=5+Math.floor(u()*big),n2=5+Math.floor(u()*big),lo=Math.log(p/(1-p))+mu+tau*z(),r=1/(1+Math.exp(-lo));let a=0,b=0;for(let j=0;j<n1;j++)a+=u()<r;for(let j=0;j<n2;j++)b+=u()<p;d.ai.push(a);d.n1i.push(n1);d.ci.push(b);d.n2i.push(n2);x.push(2000+Math.floor(u()*15))}
const o={measure:'OR',model:'CM.EL',...d,...(q%2?{mods:x}:{})};const run=(L)=>{const t=performance.now();let f;try{f=L.rmaGlmm(o)}catch(e){f=e.message}return[f,performance.now()-t]};
const[n,tn]=run(N),[m,tm]=run(M);const w=cmpNew?run(W):[null,0];c.n++;c.tn+=tn;c.tm+=tm;c.tw+=w[1];
if(typeof n==='string'){const key=n.slice(0,200)+' | mid '+(typeof m==='string'?m.slice(0,40):'fit')+' | new '+(typeof w[0]==='string'?w[0].slice(0,40):w[0]?'fit':'-');c.errN[key]=(c.errN[key]??0)+1;if(w[0]&&typeof w[0]!=='string')worst.push(['ERR',q,n.slice(17,70),w[0].tau2,w[0].beta.join(),w[0].se.join()].join(' '));continue}
if(JSON.stringify(n)===JSON.stringify(m))c.sameMid++;else if(typeof m!=='string'&&m.tau2<1)c.midDiff=(c.midDiff??0)+1;
if(w[0]){if(typeof w[0]==='string'){worst.push('newERR '+w[0]);continue}if(JSON.stringify(n)===JSON.stringify(w[0]))c.sameNew++;const dl=n['fit.stats'].ll-w[0]['fit.stats'].ll,ds=Math.max(...n.se.map((s,i)=>rel(s,w[0].se[i]))),dq=rel(n['QE.Wld'],w[0]['QE.Wld']);if(Math.abs(dl)>1e-9||ds>1e-6||dq>1e-9)worst.push([q,'tau2',n.tau2,'dll',dl,'dse',ds,'dQE',dq,'t',tn|0,w[1]|0].join(' '))}
if(tn>4*tm+300)worst.push(['SLOW',q,tn|0,tm|0,n.tau2].join(' '))}
console.log(c);console.log(worst.slice(0,25).join('\n'))
