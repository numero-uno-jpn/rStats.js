setTimeout(()=>process.exit(9),100000).unref();
const F=process.argv[2]??"cur",M=await import(F==="cur"?"./cur.mjs":"../r11/lib/"+F+".mjs"),O=await import("../r11/lib/new.mjs");for(const m of [M,O])m.setWarningHandler?.(()=>{});
let s=+(process.argv[3]??7);const u=()=>(s=(s*48271)%2147483647)/2147483647,z=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(6.283185307179586*u());
const T0=Date.now(),bad={};let N=0,shown=0,vsold=0,oldN=0,kOld=0;
while(Date.now()-T0<30000){N++;const n=4+Math.floor(u()*30),sd=[1,2,6,30][Math.floor(u()*4)],o=[0,20,45000][Math.floor(u()*3)];
 const x=Array.from({length:n},()=>Math.round(o+sd*z()+(u()<.3?5*sd:0)));const W=Math.floor(u()*4);
 const y=W===0?undefined:x.map(()=>W===1?Math.floor(u()*3):W===2?1+Math.floor(u()*4):Math.round(10*u()+1)/10);if(y&&!y.some(v=>v>0))continue;
 const est=u()<.5?"BIC":"BIC 3.4.12",k=[undefined,[1,6],[2,5],3][Math.floor(u()*4)],method=["linear","loglinear","quadratic"][Math.floor(u()*3)];
 if(k===3&&new Set(x).size<3)continue;
 const f=(m,q,c)=>m.ckmeans(x.map(v=>v*q+c),k,{method,estimateK:est,...(y?{y}:{})});const a=f(M,1,0);
 for(const [q,c] of [[.1,0],[1/3,0],[1e-6,0],[7,0],[1,1000],[.1,20],[1/3,12345.6]]){const b=f(M,q,c);
  const eq=a.cluster.every((v,i)=>v===b.cluster[i])&&a.withinss.every((v,i)=>Math.abs(v-b.withinss[i]/q/q)<=1e-5*(1+a.totss)*Math.max(1,1e-3/q));
  if(!eq){const key=[est,W,JSON.stringify(k),q,c].join(" ");bad[key]=(bad[key]??0)+1;if(shown++<4)console.log(key,JSON.stringify({x,y}),a.centers,b.centers.map(v=>(v-c)/q))}}
 const w=f(O,1,0);oldN++;if(w.cluster.some((v,i)=>v!==a.cluster[i])){vsold++;if(w.centers.length!==a.centers.length)kOld++;if(vsold<4)console.log("OLD whole differs",est,JSON.stringify({k,x,y}),w.centers,a.centers,w.totWithinss,a.totWithinss)}
}
console.log({N,vsold,kOld});console.log(Object.entries(bad).map(([k,v])=>v+"  "+k).join("\n").slice(0,3000));
