for(const k of ["old","new"]){const N=await import("../lib/"+k+".mjs");N.setWarningHandler?.(()=>{});
let s=9;const u=()=>(s=(s*48271)%2147483647)/2147483647,z=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(6.283185307*u());
for(const n of [2000,20000]){const d={X:[],M:[],pre:[],Y:[],G:[],W:[]};for(let i=0;i<n;i++){const X=z(),p=z();d.X.push(X);d.pre.push(p);d.W.push(z());d.G.push("abcdefghij"[Math.floor(10*u())]);const M=X+p+z();d.M.push(M);d.Y.push(M+X+z())}
const m=N.lm("M ~ X + pre + G",d),y=N.lm("Y ~ X + M + pre + G",d),m2=N.lm("I(M - pre) ~ X + pre + G",d),y2=N.lm("Y ~ X + I(M - pre) + pre + G",d),y3=N.lm("Y ~ X + I(M - pre)*W + pre + G",d);
const t=(l,f)=>{const a=performance.now();let o="";try{f()}catch(e){o=e.message.slice(0,90)}console.log(k,n,l,(performance.now()-a).toFixed(0)+"ms",o)};
t("sobel M",()=>N.sobelTest(m,y,{treat:"X",mediator:"M"}));t("sobel I()",()=>N.sobelTest(m2,y2,{treat:"X",mediator:"I(M - pre)"}));t("MC I()",()=>N.mediationMonteCarlo(m2,y2,{treat:"X",mediator:"I(M - pre)",nmc:1000}));
t("simSlopes",()=>N.simSlopes(y3,d,{pred:"I(M - pre)",modx:"W"}));t("lm",()=>N.lm("Y ~ X + M + pre + G",d));
if(n<=2000){const y4=N.lm("Y ~ X + I(M / pre)+w+I(w/h) + pre + G",{...d,w:d.X.map(()=>1+u()),h:d.X.map(()=>1+u())});}
}}
