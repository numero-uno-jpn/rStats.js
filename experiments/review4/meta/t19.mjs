import {N,O,rng,tr,inv,rel} from './h.mjs';
console.log(Object.keys(N).filter(k=>/rma|meta(?!l)|vcalc|regtest|ranktest|baujat|labbe|funnel|forest|gosh|radial/i.test(k)).join(' '));
const y=[.1,.5,.9,.2,.7,1.1,.4,.8],v=[.02,.05,.03,.04,.02,.06,.03,.05],x=[1,3,5,2,4,6,2,7],z=[3,1,4,1,5,9,2,6];
const S=o=>typeof o==='string'?o:JSON.stringify(o,(k,q)=>k==='dataUsage'||k==='fit'?undefined:q).slice(0,330);
for(const m of ['rma','lm'])for(const l of [N,O]){console.log(m,l===N?'new':'old','own col last',S(tr(()=>l.regtest(l.rma(y,v,{mods:x.map(q=>[q,1]),intercept:false}),{model:m}))));}
console.log('intercept model',S(N.regtest(N.rma(y,v,{mods:x}))),S(N.regtest(N.rma(y,v,{mods:x}),{model:'lm'})));
// rmaGlmm own col, btt
const d={measure:'OR',ai:[4,6,3,62,33,18],bi:[119,300,228,536,508,482],ci:[11,29,11,248,47,30],di:[128,274,209,619,560,460]};const xx=[1,2,5,3,4,7];
for(const l of [N,O]){const f=tr(()=>l.rmaGlmm({...d,mods:xx.map(q=>[q,1]),intercept:false}));console.log('glmm',S([f.names,f.beta,f.QM,f.QMdf]))}
console.log(S([N.rmaGlmm({...d,mods:xx})].map(f=>[f.names,f.beta,f.QM,f.QMdf])));
// btt with own column in rmaMv
for(const l of [N,O]){const f=l.rmaMv(y,v,{mods:x.map((q,i)=>[q,1,z[i]]),intercept:false,random:'~1|id',data:{id:x.map((_,i)=>i)},btt:[1]});console.log('mv btt 1 (user: x)',f.names,f.btt,f.QM)}
// two ones columns; constant column 1 plus dropped
for(const l of [N,O]){const f=tr(()=>l.rma(y,v,{mods:x.map((q)=>[q,1,1]),intercept:false}));console.log(S(f.beta),f.warnings, S(tr(()=>l.predictRma(f,{newmods:[[4,1,1]]}))),S(tr(()=>l.predictRma(f,{newmods:[4]}))))}
// dropped predictors: newmods beginning with 1
for(const l of [N,O]){const f=l.rma(y,v,{mods:x.map(q=>[q,2*q])});console.log(f.beta.rows.flat(),S(tr(()=>l.predictRma(f,{newmods:[[1,2]]}))),S(tr(()=>l.predictRma(f,{newmods:[[1]]}))),S(tr(()=>l.predictRma(f,{newmods:[[4,8]]}))))}
// metareg first missing
const m=N.metagen(y,v.map(Math.sqrt));for(const mo of [[null,3,5,2,4,6,2,7],['',3,5,2,4,6,2,7],new Float64Array(x)]){const f=tr(()=>N.metareg(m,mo));console.log(typeof f==='string'?f:[f.k,f.beta.rows.flat()])}
// netmeta NaN whole arm in 3-arm
const TE=[.2,.5,.3,.1,.4,.25],se=[.1,.12,.13,.2,.15,.18],t1=['A','A','B','A','B','A'],t2=['B','C','C','B','C','C'],st=['1','1','1','2','3','4'];
const cut=(i)=>TE.map((q,j)=>i.includes(j)?NaN:q);
for(const l of [N,O])console.log(S(tr(()=>{const f=l.netmeta(cut([1,2]),se,t1,t2,st);return [f['TE.common'].values,f.Q,f.tau2]})),S(tr(()=>l.netmeta(cut([2]),se,t1,t2,st).Q)));
const f=N.netmeta([.2,.1,.4,.25],[.1,.2,.15,.18],['A','A','B','A'],['B','B','C','C'],['1','2','3','4']);console.log(S([f['TE.common'].values,f.Q,f.tau2]));
// pairwise both-zero in a three-arm trial
for(const l of [N,O]){const p=l.pairwise({treat:['A','B','C','A','B','B','C'],studlab:['1','1','1','2','2','3','3'],event:[0,0,3,4,6,5,2],n:[20,22,21,30,30,40,41]});console.log(S(p),S(tr(()=>{const q=l.netmeta(p.TE,p.seTE,p.treat1,p.treat2,p.studlab);return[q['TE.random'].values,q.warnings]})))}
