import * as m from "../../stage1/lib/rstats.mjs";
const x=Array.from({length:20},(_,i)=>i+1),y=x.map(i=>i<=11?0:i-11),f=v=>v.map(a=>+a.toFixed(2)).join(" ");
console.log("y          ",f(y));console.log("loessSmooth",f(m.loessSmooth(x,y,{evaluation:20}).y));const s=m.loess(x,y,{family:"symmetric",span:.5});console.log("symmetric  ",f(s.fitted),s.warnings);console.log("gaussian   ",f(m.loess(x,y,{span:.5}).fitted));console.log("lowess     ",f(m.lowess(x,y).y));
const TE=[.1,.9,.4,1.2,-.3,.5,.8,.2],se=[.1,.2,.15,.3,.1,.25,.2,.12],g=["a","a","a","a","b","b","b","b"],o={methodRandomCi:"HK",levelMa:.99};
const refit=(...a)=>{const i=a[0];return m.metagen(i.map(k=>TE[k]),i.map(k=>se[k]),o)};
for(const tc of [false,true])try{const r=m.metaSubgroup(m.metagen(TE,se,o),g,refit,{tauCommon:tc});console.log("M5 tauCommon",tc,r["lower.random.w"],r["upper.random.w"])}catch(e){console.log("M5",e.message)}
