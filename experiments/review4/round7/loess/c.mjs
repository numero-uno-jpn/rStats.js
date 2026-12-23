import {old,mid,nw,ref,dot} from "./lib.mjs";import {readFileSync} from "fs";
const c=JSON.parse(readFileSync("b.json"));let nanc=[0,0,0,0];
for(const k in c){const fam=k.split("|")[0];
 if(k.includes("|nan|"))for(const e of c[k]){const o={span:e.span,degree:e.degree,family:fam};const m=mid.loess(e.x,e.y,o),b=nw.loess(e.x,e.y,o),D=nw.loess(e.x,e.y,{...o,surface:"direct"}),a=old.loess(e.x,e.y,o);
  nanc[0]++;if(m.fitted.some(v=>v!==v))nanc[1]++;if(D.fitted.some(v=>v!==v))nanc[2]++; if(nanc[0]%9==1){console.log(e.g,e.n,JSON.stringify(o),b.warnings,"\n x",e.x.map(v=>+v.toFixed(2)).join(),"\n y",e.y.map(v=>+v.toFixed(1)).join());for(const [q,f] of [["old",a],["mid",m],["new",b]])console.log(q,f.fitted.map(v=>v.toFixed(1)).join(),"| rob",f.loessState.robust.map(v=>v.toFixed(2)).join())}}
 if(k.includes("farther")&&!k.includes("nan"))for(const e of c[k])if(e.d>.01){console.log("FAR",fam,e.g,e.n,e.span,e.degree,e.d,e.eo,e.en);if(e.n<=20){const o={span:e.span,degree:e.degree,family:fam};const a=old.loess(e.x,e.y,o),b=nw.loess(e.x,e.y,o);console.log(" x",e.x.map(v=>+v.toFixed(2)).join(),"\n y",e.y.map(v=>+v.toFixed(1)).join(),"\n o",a.fitted.map(v=>v.toFixed(2)).join(),"\n n",b.fitted.map(v=>v.toFixed(2)).join(),"\n ro",a.loessState.robust.map(v=>v.toFixed(2)).join(),"\n rn",b.loessState.robust.map(v=>v.toFixed(2)).join())}}
}
console.log(nanc)
