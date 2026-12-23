// oneDelta of saturated and nearly saturated fits beside the rounding of its rows, n eps^2 sum of squares of absolute row sums
// OLD, BEFORE, NOW: bundles of 1.49.1, of the commit before this block and of the working tree (../Q16/bundle.sh), as absolute paths
setTimeout(()=>process.exit(1),100e3).unref();
const P=await import(process.argv[2]??process.env.BEFORE),O=await import(process.env.OLD);for(const m of [P,O])m.setWarningHandler?.(()=>{});
let s=5;const u=()=>(s=(s*48271)%2147483647)/2147483647,z=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(2*Math.PI*u());
const K={two:()=>[u(),u()],"two large":()=>[2000+u(),1e6+u()],collinear:()=>{const t=u();return [t,t+1e-3*z()]},"collinear 1e-6":()=>{const t=u();return [t,t+1e-6*z()]},skew:()=>[Math.exp(2*z()),Math.exp(2*z())],doses:()=>[Math.floor(4*u()),u()],three:()=>[u(),u(),u()],"four":()=>[u(),u(),u(),u()],one:()=>[u()],"one skew":()=>[Math.exp(2*z())],"one int":()=>[Math.floor(12*u())],"one near":()=>[Math.floor(4*u())+1e-5*u()]};
const H={};let ex=[];
for(const k in K)for(let r=0;r<700;r++){const n=[4,5,6,8,10,12,15,20][Math.floor(8*u())],X=Array.from({length:n},K[k]),y=X.map(()=>50+z()),o={span:[.2,.3,.5,.75,1][Math.floor(5*u())],degree:[0,1,2][Math.floor(3*u())],surface:u()<.5?"direct":"interpolate"};if(u()<.4)o.weights=X.map(()=>[1,10,.01,1e-6,u(),.5][Math.floor(6*u())]);
let f,g;try{f=P.loess(X,y,o);g=O.loess(X,y,o)}catch{continue}
if(f.enp<n*.9)continue;const d=f.oneDelta;const b=d<=0?"<=0":"1e"+Math.floor(Math.log10(d/n));const kind=f.surface;H[kind]??={};const c=(H[kind][b]??=[0,0]);c[0]++;if(!Number.isFinite(g.s)||g.oneDelta<1e-12)c[1]++;
if(d>0&&d/n<1e-7&&d/n>1e-28)ex.push([k,kind,n,JSON.stringify(o).slice(0,60),d/n,g.oneDelta/n,Math.max(...f.residuals.map(Math.abs))].join(" "))}
for(const k in H)console.log(k,Object.entries(H[k]).sort((a,b)=>parseFloat(a[0])-parseFloat(b[0])).map(([b,c])=>b+":"+c.join("/")).join("  "));console.log(ex.sort((a,b)=>0).slice(0,40).join("\n"));
