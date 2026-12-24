import {N,O,rng,tr,inv,rel} from './h.mjs';
const sh=a=>typeof a==='string'?a:JSON.stringify({k:a.k,TE:a.TE,lower:a.lower,tau2:a.tau2});
for(const [e,n] of [[[0,0,3,5,2],[10,12,30,40,25]],[[10,12,3,5,2],[10,12,30,40,25]],[[1,0,0,0,0],[10,12,30,40,25]],[[3,3,3,5],[20,20,20,20]],[[2,NaN,3,5,2],[10,12,30,40,25]]]){const m=tr(()=>N.metapropGlmm(e,n));console.log('fit',typeof m==='string'?m:m['TE.common']);if(typeof m==='string')continue;for(const f of ['metacum','metainf'])console.log(f,JSON.stringify(e),'new',sh(tr(()=>N[f](m))),'| old',sh(tr(()=>O[f](O.metapropGlmm(e,n)))))}
// rmaPeto / rmaMh steps
const d={ai:[0,0,3,5],bi:[10,12,27,35],ci:[0,0,6,2],di:[10,14,20,30]};
for(const fn of ['rmaPeto','rmaMh'])for(const l of [N,O]){const f=tr(()=>l[fn](fn==='rmaMh'?{measure:'OR',...d}:d));console.log(fn,l===N?'new':'old',JSON.stringify(tr(()=>l.cumulRmaMh(f))).slice(0,300),JSON.stringify(tr(()=>l.leave1outRmaMh(f))).slice(0,300))}
// escalc edge
console.log(JSON.stringify([N.escalc('MD',{m1i:[1,2],sd1i:[0,1],n1i:[5,5],m2i:[1,1],sd2i:[0,1],n2i:[5,5]}),N.escalc('SMD',{m1i:[1,2],sd1i:[0,1],n1i:[5,5],m2i:[1,1],sd2i:[0,1],n2i:[5,5]}),tr(()=>N.escalc('PLO',{xi:[5,-1],ni:[3,4]})),tr(()=>N.escalc('IRR',{x1i:[-1,3],x2i:[2,2],t1i:[1,1],t2i:[2,2]})),tr(()=>N.escalc('OR',{ai:['3',2],bi:[4,5],ci:[1,null],di:[4,5]})),tr(()=>N.escalc('OR',{ai:[3,2],n1i:[4,5],ci:[1,3],n2i:[4,NaN]})) ]));
// EE v=0
for(const l of [N,O])console.log(JSON.stringify([tr(()=>l.rma([1,2,3],[0,1,1],{method:'EE',weights:[1,1,1]}).beta?.rows),tr(()=>l.rma([1,2,3],[0,1,1],{method:'EE'}).beta?.rows)]));
// equal y, no intercept; y all 0; shift
for(const l of [N,O])console.log(JSON.stringify([[2,2,2],[0,0,0]].map(y=>['REML','EE','DL'].map(m=>{const f=tr(()=>l.rma(y,[1,2,3],{mods:[1,2,4],intercept:false,method:m}));return f.QE===undefined?f:[f.QE,f.tau2,f.QEp]}))));
// confint PL for bimodal
const y=[1.14,1.55,0.08],se=[0.73,0.66,0.04],v=se.map(s=>s*s);
for(const t of ['QP','PL'])for(const l of [N,O]){const f=l.rma(y,v,{method:'ML'});console.log(t,f.tau2,l.confintRma(f,{type:t}).random.rows[0])}
