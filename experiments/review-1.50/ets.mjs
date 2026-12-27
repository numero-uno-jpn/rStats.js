import * as N from "./now.mjs"; import * as P from "./before.mjs"; import * as O from "./merge.mjs";
const w=+process.argv[2]; let s=1000+w*7777; const R=()=>{s=(s*1664525+1013904223)%4294967296;return s/4294967296;}; const g=()=>Math.sqrt(-2*Math.log(1-R()))*Math.cos(6.283185307*R());
const c={}; const add=(k)=>c[k]=(c[k]??0)+1; const T=Date.now(); let tn=0,tp=0,worse=[];
const f=(L,z,o)=>{try{return L.ets(z,o).loglik}catch{return -Infinity}};
while(Date.now()-T<50000){const n=R()<.5?20:32,m=4,z=Array.from({length:n},(_,i)=>+(100+5*Math.sin(i*1.57)+.3*i*(R()<.5?1:0)+3*g()).toFixed(2));z[Math.floor(R()*8)]*=[10,50,.02][Math.floor(R()*3)];
 const [A,B]=R()<.75?["MAA","MNA"]:["MAN","MNN"],o={frequency:m,model:A,damped:false};
 const old=f(O,z,o); if(Number.isFinite(old)){ if(R()<.1){add(A+" old finite same="+(f(N,z,o)===f(P,z,o)));} continue; }
 const base=f(N,z,{...o,model:B}); let t=performance.now(); const a=f(N,z,o); tn+=performance.now()-t; t=performance.now(); const p=f(P,z,o); tp+=performance.now()-t;
 add(A+" total"); if(a<base-2) add(A+" now >2 below"); else if(a<base-.3) add(A+" now .3-2 below"); if(p<base-2) add(A+" before >2 below"); if(a>p+1e-3) add(A+" better"); if(a<p-1e-3){add(A+" worse");} if(a<base-2&&worse.length<2)worse.push([a,base,JSON.stringify(z)]);}
console.log(c,"ms now",tn|0,"before",tp|0); for(const x of worse)console.log(x.join(" "));
