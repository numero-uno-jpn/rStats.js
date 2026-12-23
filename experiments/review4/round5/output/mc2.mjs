const L={};for(const k of ["old","new"]){L[k]=await import("../lib/"+k+".mjs");L[k].setWarningHandler?.(()=>{})}
const N=L.new;let s=77;const u=()=>(s=(s*48271)%2147483647)/2147483647,z=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(6.283185307*u());
const T0=Date.now();let nn=0,bad=0,badx=0,bo=0;const show=[];
const meths=["PaBa","PBequi","TS","PaBaLarge","Deming","LinReg","WLinReg"];
const run=(lib,x,y,me,seed)=>{lib.setSeed(seed);const q=lib.mcreg(x,y,{methodReg:me,methodCi:"bootstrap",methodBootstrapCi:"BCa",nsamples:199});return [q.slope.estimate,...q.slope.confInt,q.intercept.estimate,...q.intercept.confInt]};
while(Date.now()-T0<20000){const d=[0,1,2][Math.floor(u()*3)],n=[6,10,20,30][Math.floor(u()*4)],me=meths[Math.floor(u()*7)];const xi=[],yi=[];
for(let i=0;i<n;i++){const v=20+5*z();xi.push(Math.round((v+z())*10**d));yi.push(Math.round((1.1*v+z())*10**d))}
const seed=1+Math.floor(u()*1e6);try{const base=run(N,xi,yi,me,seed);
 for(const [fx,fy] of [[1/10**d,1/10**d],[1e-6,1e-6],[2.54,2.54],[0.1,7],[1e6,1e-3]]){const r=run(N,xi.map(v=>v*fx),yi.map(v=>v*fy),me,seed);nn++;
  const e=[...base.slice(0,3).map(v=>v*fy/fx),...base.slice(3).map(v=>v*fy)];if(me==="PaBa"&&false)continue;
  if(r.some((v,i)=>Math.abs(v-e[i])>1e-7*Math.max(Math.abs(e[i]),i>2?fy*10**d:0))){bad++;if(show.length<6)show.push([me,n,d,fx,fy,r.map(v=>v.toPrecision(6)),e.map(v=>v.toPrecision(6)),JSON.stringify(xi),JSON.stringify(yi),seed].join(" | "))}}
 const f2=[1+Math.random()*0];
 if(["PaBa","PBequi","Deming","PaBaLarge"].includes(me)){const r=run(N,yi,xi,me,seed);const e=[1/base[0],1/base[2],1/base[1]];const o=run(L.old,yi,xi,me,seed),ob=run(L.old,xi,yi,me,seed);
  if(r.slice(0,3).some((v,i)=>Math.abs(v/e[i]-1)>.02))badx++; if([1/ob[0],1/ob[2],1/ob[1]].some((v,i)=>Math.abs(o[i]/v-1)>.02))bo++;}
 }catch(e){}}
console.log({nn,bad,badx,bo});console.log(show.join("\n"));
