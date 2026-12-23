import * as N from '../lib/new.mjs'; import * as O from '../lib/old.mjs'; import {R,Z,A,pick,T,near} from './lib.mjs';
const lu=(a,b)=>Math.exp(Math.log(a)+R()*(Math.log(b)-Math.log(a)));
const specs={
 powerTTest:()=>({p:{n:Math.round(lu(3,3000)),delta:lu(1e-3,2),sd:lu(1e-3,2),sigLevel:lu(1e-8,.3)},o:{type:pick(['two.sample','one.sample','paired']),alternative:pick(['two.sided','one.sided']),strict:R()<.3}}),
 powerPropTest:()=>{const p1=R()*.8;return{p:{n:Math.round(lu(5,20000)),p1,p2:p1+(1-p1)*R(),sigLevel:lu(1e-8,.3)},o:{alternative:pick(['two.sided','one.sided']),strict:R()<.3}}},
 powerAnovaTest:()=>({p:{groups:2+Math.floor(R()*6),n:Math.round(lu(3,200)),betweenVar:lu(1e-6,3),withinVar:lu(1e-6,3),sigLevel:lu(1e-8,.3)},o:{}}),
 pwrTTest:()=>({p:{n:Math.round(lu(3,3000)),d:lu(1e-2,3),sigLevel:lu(1e-8,.3)},o:{type:pick(['two.sample','one.sample','paired']),alternative:pick(['two.sided','greater'])}}),
 pwrT2nTest:()=>({p:{n1:Math.round(lu(3,3000)),n2:Math.round(lu(3,3000)),d:lu(1e-2,3),sigLevel:lu(1e-8,.3)},o:{alternative:pick(['two.sided','greater'])}}),
 pwr2pTest:()=>({p:{n:Math.round(lu(3,3000)),h:lu(1e-2,3),sigLevel:lu(1e-8,.3)},o:{alternative:pick(['two.sided','greater'])}}),
 pwrPTest:()=>({p:{n:Math.round(lu(3,3000)),h:lu(1e-2,3),sigLevel:lu(1e-8,.3)},o:{alternative:pick(['two.sided','greater'])}}),
 pwrNormTest:()=>({p:{n:Math.round(lu(3,3000)),d:lu(1e-2,3),sigLevel:lu(1e-8,.3)},o:{alternative:pick(['two.sided','greater'])}}),
 pwr2p2nTest:()=>({p:{n1:Math.round(lu(3,3000)),n2:Math.round(lu(3,3000)),h:lu(1e-2,3),sigLevel:lu(1e-8,.3)},o:{alternative:pick(['two.sided','greater'])}}),
 pwrRTest:()=>({p:{n:Math.round(lu(5,3000)),r:lu(1e-2,.95),sigLevel:lu(1e-8,.9)},o:{alternative:pick(['two.sided','greater'])}}),
 pwrChisqTest:()=>({p:{N:Math.round(lu(5,3000)),w:lu(1e-2,2),sigLevel:lu(1e-8,.3)},o:{df:1+Math.floor(R()*6)}}),
 pwrAnovaTest:()=>({p:{k:3+Math.floor(R()*6),n:Math.round(lu(3,200)),f:lu(1e-2,2),sigLevel:lu(1e-8,.3)},o:{}}),
 pwrF2Test:()=>({p:{u:2+Math.floor(R()*6),v:Math.round(lu(3,3000)),f2:lu(1e-3,2),sigLevel:lu(1e-8,.3)},o:{}}),
};
const t0=Date.now();
for(const f in specs){const st={};
 for(let k=0;k<250;k++){const {p,o}=specs[f]();const pw=T(()=>N[f]({...p,...o}).power);if(pw.err){(st['ERR '+pw.err.slice(0,60)]??=[0,p])[0]++;continue}
  if(!(pw>.02&&pw<.999)||pw<p.sigLevel*1.5)continue;
  const po=O[f]({...p,...o}).power;if(!near(pw,po,1e-12))(st.oldpow??=[0,p,o,pw,po])[0]++;
  for(const key in p){const q={...p,...o,power:pw,[key]:null};const r=T(()=>N[f](q));if(r.err){(st['err '+key+' '+r.err.slice(0,60)]??=[0,p,o,pw])[0]++;continue}
   const back=T(()=>N[f]({...q,power:undefined,[key]:r[key]}).power);const e=Math.abs(back-pw);const s=st[key]??=[0,0,null];s[0]++;if(!(e<=s[1])){s[1]=e;s[2]=[p,o,pw,r[key],back,T(()=>O[f](q)[key])]} if(e>.01)s[3]=(s[3]??0)+1}}
 console.log('##',f,Date.now()-t0);for(const k in st)console.log('  ',k,JSON.stringify(st[k]).slice(0,420))}
