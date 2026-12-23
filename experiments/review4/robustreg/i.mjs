import * as N from '../lib/new.mjs';import * as O from '../lib/old.mjs';import{rng,norm}from'./lib.mjs';import{lmfit}from'./lm.mjs';
const T0=Date.now(),c={},sh={};
const L1=(m,x,s)=>1/(1+Math.exp((m-x)/s));
const M={
 SSlogis:{p:['A','m','s'],fn:(p,x)=>p[0]*L1(p[1],x,p[2]),t:(r,g)=>[g.neg*10,5,g.fall*(.7+r()*1.3)]},
 SSfpl:{p:['A','B','m','s'],fn:(p,x)=>p[0]+(p[1]-p[0])*L1(p[2],x,p[3]),t:(r,g)=>{const a=g.neg*2+g.off,b=g.neg*12+g.off;return[g.fall>0?a:b,g.fall>0?b:a,5,.7+r()]}},
 SSmicmen:{p:['V','K'],fn:(p,x)=>p[0]*x/(p[1]+x),t:(r,g)=>[g.neg*10,1+r()*4]},
 SSasymp:{p:['A','R','l'],fn:(p,x)=>p[0]+(p[1]-p[0])*Math.exp(-Math.exp(p[2])*x),t:(r,g)=>g.fall>0?[g.neg*10+g.off,g.neg*1+g.off,-1.5+r()]:[g.neg*1+g.off,g.neg*10+g.off,-1.5+r()]},
 SSasympOrig:{p:['A','l'],fn:(p,x)=>p[0]*(1-Math.exp(-Math.exp(p[1])*x)),t:(r,g)=>[g.neg*10,-1.5+r()]},
 SSasympOff:{p:['A','l','c'],fn:(p,x)=>p[0]*(1-Math.exp(-Math.exp(p[1])*(x-p[2]))),t:(r,g)=>[g.neg*10,-1.5+r(),r()*.5]},
 SSgompertz:{p:['A','b','c'],fn:(p,x)=>p[0]*Math.exp(-p[1]*p[2]**x),t:(r,g)=>[g.neg*10,2+r()*2,.5+r()*.3]},
 SSweibull:{p:['A','D','l','w'],fn:(p,x)=>p[0]-p[1]*Math.exp(-Math.exp(p[2])*x**p[3]),t:(r,g)=>[g.neg*(g.fall>0?12:2)+g.off,g.neg*g.fall*10,-3,1.4+r()]},
 SSbiexp:{p:['A','l','B','k'],fn:(p,x)=>p[0]*Math.exp(-Math.exp(p[1])*x)+p[2]*Math.exp(-Math.exp(p[3])*x),t:(r,g)=>[g.neg*6,.5,g.neg*4,-2]},
};
const ks=Object.keys(M);
for(let s=1;Date.now()-T0<50000;s++){const r=rng(s*49979687);const k=ks[s%ks.length],m=M[k];const g={neg:r()<.3?-1:1,fall:r()<.5?-1:1,off:r()<.2?100*Math.sign(r()-.5):0};const t=m.t(r,g);const n=10+Math.floor(r()*14);const sx=[1,1,1,100,.01][Math.floor(r()*5)],sy=[1,1,1,1e3,1e-3][Math.floor(r()*5)];
const x0=Array.from({length:n},(_,i)=>.3+11*i/n);const sd=[.05,.2,.4][Math.floor(r()*3)];const y0=x0.map(x=>m.fn(t,x)+sd*norm(r));if(r()<.5){x0.reverse();y0.reverse()}
const x=x0.map(v=>v*sx),y=y0.map(v=>v*sy);const ref=lmfit(m.fn,x0,y0,x0.map(()=>1),t).S;
const o={};for(const[l,L]of[['new',N],['old',O]]){try{o[l]=L.nls(`y~${k}(x,${m.p.join(',')})`,{x,y}).deviance/sy/sy}catch(e){o[l]=NaN}}
const cl=v=>isNaN(v)?'ERR':v>ref*(1+1e-5)+1e-12?'WORSE':'ok';const kk=k+(g.neg<0?' neg':'')+(g.fall<0?' fall':'')+(g.off?' off':'');const q='new'+cl(o.new)+' old'+cl(o.old);(c[kk]??={})[q]=(c[kk][q]??0)+1;
if((cl(o.new)!=='ok'&&cl(o.old)==='ok')||(cl(o.new)==='WORSE')){if((sh[kk]=(sh[kk]??0)+1)<=1)console.log(s,kk,q,o,ref,{n,sd,sx,sy},t)}}
for(const k of Object.keys(c).sort())console.log(k,JSON.stringify(c[k]))
