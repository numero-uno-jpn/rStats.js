// ordinary data: bit for bit as before
// node same.mjs old.mjs new.mjs part
const A=await import(process.argv[2]),B=await import(process.argv[3]);
const P=+process.argv[4];let s=99+P*7919;const u=()=>(s=(s*1103515245+12345)%2147483648)/2147483648;let bad={},n=0;
for(let k=0;k<120;k++){const m=[0,5,-40,200][k%4],g=[0,1,2].map(i=>Array.from({length:5+(k%5)},()=>m+i*u()+6*u()-3)),y=g.flat(),l=g.flatMap((v,i)=>v.map(()=>i+1)),x=y.map(()=>10*u()),t=y.map((v,i)=>v+u());
const c={ow:R=>[R.onewayTest(g),R.onewayTest(g,{varEqual:true})],t:R=>[R.tTest(g[0],g[1]),R.tTest(y,{mu:m}),R.tTest(g[0],g[1],{paired:true,varEqual:true})],z:R=>R.zTest(g[0],g[1],{sigmaX:1,sigmaY:2}),tk:R=>k%6?0:[R.TukeyHSD(g),R.pairwiseTTest(y,l),R.scheffePostHoc(y,l),R.tukeyTest(y,l),R.gamesHowellTest(y,l),R.tamhaneT2Test(y,l),R.dunnettTest(y,l),R.williamsTest(y,l)],es:R=>[R.cohensD(g[0],g[1]),R.hedgesG(g[0],g[1])],to:R=>R.tTOST(g[0],g[1],{eqb:1}),ma:R=>R.manovaSummary(R.manova("cbind(a, b) ~ g",{a:y,b:t,g:l.map(String)})),pc:R=>[R.prcomp(y.map((v,i)=>[v,x[i]])),R.princomp(y.map((v,i)=>[v,x[i]])),R.scale(y.map((v,i)=>[v,x[i]]))],ar:R=>k%5?0:R.ar(y),ss:R=>k%10?0:R.smoothSpline(x,y)};
for(const [q,f] of Object.entries(c)){const e=R=>{try{return JSON.stringify(f(R))}catch(z){return "E"+z.message}};n++;const a=e(A);if(a!==e(B))bad[q]=(bad[q]??0)+1;else if(a[0]==="E")bad["err "+q+a.slice(0,80)]=(bad["err "+q+a.slice(0,80)]??0)+1}}
console.log(P,n,"calls, different:",bad);
