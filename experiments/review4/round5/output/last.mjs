const L={};for(const k of ["old","mid","new"]){L[k]=await import("../lib/"+k+".mjs");L[k].setWarningHandler?.(()=>{})}
let s=4;const u=()=>(s=(s*48271)%2147483647)/2147483647,z=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(6.283185307*u());
let c={n:0,same:0,nan:0,out:0},ex=[];const T=Date.now();
while(Date.now()-T<20000){const n=[12,20,40][Math.floor(u()*3)],bin=u()<.5,d={X:[],M:[],Y:[]};for(let i=0;i<n;i++){const X=i%2,M=Math.round(X*2+z());d.X.push(X);d.M.push(M);d.Y.push(bin?(M+z()>1?1:0):Math.round(M+X+z()))}
 const R={};for(const k in L)try{const N=L[k];const m=N.lm("M ~ X",d),y=bin?N.glm("Y ~ X + M",d,{family:"binomial"}):N.lm("Y ~ X + M",d);N.setSeed(3);const r=N.mediate(m,y,d,{treat:"X",mediator:"M",boot:true,bootCiType:"bca",sims:100});R[k]=JSON.stringify([r.d0,r.d1,r.z0,r.tau].map(q=>q&&[q.estimate,...q.ci]))}catch(e){R[k]=e.message.slice(0,120)}
 c.n++;if(R.old===R.new)c.same++;else if(ex.length<4)ex.push(R.old+"\n"+R.new);if(/null/.test(R.new))c.nan++}
console.log(c,ex.join("\n"));
c={n:0,same:0,sameOld:0};ex=[];const T2=Date.now();
while(Date.now()-T2<20000){const n=[6,10,25][Math.floor(u()*3)],yi=[],vi=[],yr=[],d2=[];const o=[0,2000,1990,45000][Math.floor(u()*4)];for(let i=0;i<n;i++){yi.push(z());vi.push(.1+u());yr.push(o+Math.round(20*u()));d2.push(u()<.5?0:1)}
 const deg=1+Math.floor(3*u());const mods=yr.map((v,i)=>[...Array.from({length:deg},(_,p)=>v**(p+1)),d2[i],...(u<0?[]:[]),2*d2[i]+(o?v/1000:v)].slice(0,deg+1+(deg%2)));
 const R={};for(const k in L)try{const r=L[k].rma(yi,vi,{mods});R[k]=JSON.stringify((r.beta??r.coefficients??r.b),(q,v)=>typeof v==="number"?+v.toPrecision(5):v)}catch(e){R[k]=e.message.slice(0,150)}c.n++;if(R.mid===R.new)c.same++;else if(ex.length<5)ex.push([n,o,deg,R.old,R.mid,R.new,JSON.stringify(yr)].join("\n  ").slice(0,900));if(R.old===R.new)c.sameOld++}
console.log(c,ex.join("\n"));
