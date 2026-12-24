import {N,M,O,rng,nrm,T} from './c.mjs';
const r=rng(3),n=24;const v=f=>Array.from({length:n},(_, i)=>f(i));
const x=v(()=>nrm(r)),z=v(()=>nrm(r)),st=v(i=>"s"+(i>>1)),y=v(i=>.3*x[i]+nrm(r)*.3),V=v(()=>.05+.1*r());
const S=o=>o.err?"ERR "+o.err.slice(0,160):JSON.stringify([].concat(o.pred).map(q=>Number.isNaN(q)?"NaN":+q.toFixed(5)));
for(const [l,mods,nm] of [["redundant x,2x,z",x.map((a,i)=>[a,2*a,z[i]]),[[1,2,1],[null,2,1],[1,null,1],[1,2,null],["","",""]]],["redundant only full",x.map((a,i)=>[a,2*a,z[i]]),[[1,2,1]]],["const col",x.map((a,i)=>[1,a,z[i]]),[[1,2,1],[null,2,1],[1,null,1]]],["near collinear",x.map((a,i)=>[45000+a,z[i]]),[[45001,1],[null,1],[45001,""]]]]){
 for(const rob of [0,1,2])console.log(l,rob?"robust"+(rob==2?" CR2":""):"",[N,M,O].map(L=>S(T(()=>{const f=L.rmaMv(y,V,{mods,random:"~ 1 | st",data:{st}});return L.predictRmaMv(f,{newmods:nm,...(rob?{robust:L.robustRma(f,st,rob==2?{clubSandwich:true}:{})}:{})})}))).join(" | "));
 console.log("   rma",[N,O].map(L=>S(T(()=>L.predictRma(L.rma(y,V,{mods}),{newmods:nm})))).join(" | "))}
// BCa finding on decimals and integers in one call
const X=[5,11,3,6,3,1,9,4,5,8,8,8,5,9,1,3,1,10,4,7,9,3,4,7,3,10,2,4,6,10],Y=[5,11,3,5,3,2,9,4,5,8,8,8,5,10,1,4,1,10,4,7,9,4,4,6,3,11,2,4,5,10];
for(const f of [1,10])for(const [k,L] of Object.entries({N,M,O})){const a=L.mcreg(X.map(q=>q/f),Y.map(q=>q/f),{methodCi:"bootstrap",methodBootstrapCi:"BCa",nsamples:999,rngSeed:1});const q=L.mcreg(X.map(q=>q/f),Y.map(q=>q/f),{methodCi:"bootstrap",nsamples:999,rngSeed:1});console.log(f,k,a.slope,a.warnings,"quantile",q.slope.confInt)}
const X2=[7,2,9,4,6,3,8,5,1,10],R=[];for(let s=1;s<=20;s++){const a=N.mcreg(X,Y,{methodCi:"bootstrap",methodBootstrapCi:"BCa",rngSeed:s});R.push(a.slope.confInt.map(q=>+q.toFixed(3)).join("–"))}console.log("default nsamples, 20 seeds:",R.join(" "));
