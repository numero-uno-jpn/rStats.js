// ppr: 1.52.2 and the present code: beta = ys * the earlier one, everything else the same bits, saved fits read right
const N=await import("../b17/fixed.mjs"),O=await import("../old1522.mjs");for(const R of[N,O])R.setWarningHandler?.(()=>{});
let s=7;const u=()=>{s=(s*1103515245+12345)%2147483648;return s/2147483648};const bad=[];let c=0,worst=0;const end=Date.now()+40000;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),near=(a,b)=>a.every((x,i)=>{const e=Math.abs(x-b[i])/(Math.max(...b.map(Math.abs))||1);worst=Math.max(worst,e);return e<1e-12});
for(let i=0;i<3000&&Date.now()<end;i++){const n=25+Math.floor(u()*60),p=1+i%4,k=[1,1e-6,1e6,1e12,1000][i%5],o=[0,0,1e5*k][i%3],x=Array.from({length:n},()=>Array.from({length:p},()=>u()*4-2)),y=x.map(r=>o+k*(Math.sin(r[0]+(r[1]??0))+(r[2]??0)**2+.2*u()));
 const opt={nterms:1+i%2,...(i%3===0?{maxTerms:3}:{}),...(i%4===1?{smMethod:"spline",df:4}:{}),...(i%4===2?{smMethod:"gcvspline"}:{}),...(i%5===2?{weights:x.map(()=>.5+u())}:{})};
 let a,b,q;const run=f=>{try{return f()}catch(e){return String(e.message)}};a=run(()=>N.ppr(x,y,opt));b=run(()=>O.ppr(x,y,opt));q=run(()=>N.ppr(x,y,{...opt,betaScale:"standardized"}));c++;
 if(typeof b==="string"||typeof a==="string"){if(a!==b||q!==b)bad.push([i,"error",a?.length?a:"",b?.length?b:""]);continue}
 if(!near(a.beta,b.beta.map(v=>v*b.ys)))bad.push([i,"beta",a.beta,b.beta,b.ys]);
 const strip=({beta,betaScale,...r})=>r;if(!same(strip(a),strip(b))||!same(strip(q),strip(b))||!same(q.beta,b.beta))bad.push([i,"rest"]);
 const nx=x.slice(0,8).map(r=>r.map(v=>v*1.3)),P=N.pprPredict(a,nx),want=O.pprPredict(b,nx);
 for(const[w,z]of[["new",P],["standardized",N.pprPredict(q,nx)],["saved by 1.52.2",N.pprPredict(JSON.parse(JSON.stringify(b)),nx)],["saved now",N.pprPredict(JSON.parse(JSON.stringify(a)),nx)]])if(!near(z,want))bad.push([i,w,z.slice(0,2),want.slice(0,2)])}
console.log("ppr cases",c,"differences",bad.length,"largest relative difference",worst,JSON.stringify(bad.slice(0,5)).slice(0,900));
