// scale models with a continuous covariate (alone, with the group, far from 0)
import*as N from"/private/tmp/claude-501/s/310543770775/scratchpad/r26/lib/new.mjs";import{rng}from"./glmlib.mjs";
const D={logit:r=>Math.log(r/(1-r)),probit:r=>Math.log(r/(1-r))/1.7,cauchit:r=>Math.tan(Math.PI*(r-.5)),cloglog:r=>Math.log(-Math.log(1-r)),loglog:r=>-Math.log(-Math.log(r))};
export function make(seed,lo,hi,mode,link){const r=rng(seed),n=lo+Math.floor(r()*(hi-lo+1)),x=[],g=[],z=[],y=[],at=mode=="far"?5:0,s=(r()-.5)*1.2,b=(r()-.3)*1.2,bg=(r()-.5)*2;
 for(let i=0;i<n;i++){const X=Math.round((r()-.5)*40)/10,G=r()<.5,Z=Math.round(r()*30)/10;x.push(X);g.push(G?"b":"a");z.push(Z+at);const l=b*X+bg*G+Math.exp(s*(Z-1.5))*D[link](r()*.998+.001);y.push("L"+(l>-.9)+(l>.9))}
 y.forEach((v,i)=>y[i]={"Lfalsefalse":"L0","Ltruefalse":"L1","Ltruetrue":"L2"}[v]);if(new Set(y).size<3||new Set(g).size<2)return null;const two=mode=="two",o={link,levels:{y:["L0","L1","L2"]},scale:two?"~ g + z":"~ z"};let A;try{A=N.clm("y ~ x + g",{x,g,z,y},o)}catch{return null}
 const gb=g.map(v=>+(v=="b"));return{d:{x,g,z,y},o,fm:"y ~ x + g",A,n,P:{link,K:3,y:y.map(v=>+v[1]),w:Array(n).fill(1),N:x.map(()=>[1]),X:x.map((v,i)=>[v,gb[i]]),S:z.map((v,i)=>two?[gb[i],v]:[v])}}}
