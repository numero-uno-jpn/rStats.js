import {N,M,O,rng,q,bfgs} from "./h.mjs";import {cor,eig} from "./gen.mjs";
const u=rng(+process.argv[2]);const t0=Date.now();const cnt={};const add=k=>cnt[k]=(cnt[k]??0)+1;let shown=0;const lim=+(process.argv[3]??50000);
const pats={ring4:[4,[[0,1],[1,2],[2,3],[0,3]]],ring5:[5,[[0,1],[1,2],[2,3],[3,4],[0,4]]],theta:[5,[[0,1],[1,2],[2,3],[0,3],[0,4],[4,2]]],k4s:[5,[[0,1],[0,2],[0,3],[1,2],[1,3],[2,4],[4,3]]],full5:[5,[[0,1,2,3,4]]],full4:[4,[[0,1,2,3]]]};
// largest margin: max lambda_min over completions by gradient-free vectors LSQ
function dist(J,fx){const f=w=>{let s=0;const R=Array.from({length:J},(_,i)=>w.slice(i*J,i*J+J)),n=R.map(r=>Math.hypot(...r));for(const[i,j,v]of fx)s+=(R[i].reduce((a,b,c)=>a+b*R[j][c],0)/n[i]/n[j]-v)**2;return -s;};let b=-Infinity;for(let k=0;k<6&&b<-1e-14;k++){const r=bfgs(f,Array.from({length:J*J},()=>u.n()),400);b=Math.max(b,r.f);}return Math.sqrt(Math.max(0,-b));}
while(Date.now()-t0<lim){const nm=Object.keys(pats)[Math.floor(u()*6)],[J,P]=pats[nm];const y=[],V=[],lv=[],st=[];for(let i=0;i<P.length*(P.length===1?6:2);i++)for(const l of P[i%P.length]){y.push(+u.n().toFixed(2));V.push(.05);lv.push(l);st.push(i);}
 const co=(i,j)=>P.some(p=>p.includes(i)&&p.includes(j));const imposs=u()<.4;
 const rank=2+Math.floor(u()*(J-1));const B=Array.from({length:J},()=>Array.from({length:rank},()=>u.n()));const nn=B.map(b=>Math.hypot(...b));
 const fx=[],rho=[];for(let i=0;i<J;i++)for(let j=i+1;j<J;j++){if(!co(i,j)||u()<.15){rho.push(null);continue;}const v=imposs?+(u()*2-1).toFixed(2):Math.max(-1,Math.min(1,B[i].reduce((a,b,c)=>a+b*B[j][c],0)/nn[i]/nn[j]));rho.push(v);fx.push([i,j,v]);}
 if(fx.length<3)continue;const a=performance.now();
 const f=q(()=>N.rmaMv(y,V,{random:"~ lv | st",struct:"UN",data:{lv:lv.map(l=>"L"+l),st:st.map(i=>"s"+i)},rho,tau2:Array(J).fill(.5),method:"ML"}));const ms=performance.now()-a;
 const key=nm+(imposs?" random":" possible r"+(rank<J?rank:"full"));if(ms>5000)console.log("slow",ms|0,key,JSON.stringify(rho));
 if(!imposs){if(f.err){add(key+" ERR");if(shown++<20)console.log(key,f.err,JSON.stringify(rho));continue;}
  const ch=Math.max(...rho.map((v,i)=>v===null?0:Math.abs(f.rho[i]-v)));add(key+(ch>1e-6?" CHANGED":ch>1e-9?" 1e-6":" ok"));if(ch>1e-6&&shown++<20)console.log(key,ch,JSON.stringify(rho));}
 else{const d=dist(J,fx);const ch=f.err?0:Math.max(...rho.map((v,i)=>v===null?0:Math.abs(f.rho[i]-v)));if(d<1e-6&&(f.err||ch>1e-6)){add(key+" REFUSED/changed though possible");if(shown++<20)console.log(key,d,ch,f.err,JSON.stringify(rho));}
  else if(d>.03&&!f.err){add(key+" ACCEPTED impossible");if(shown++<20)console.log(key,d,JSON.stringify(rho),JSON.stringify(f.rho));}else add(key+(f.err?" refused":" accepted"));}}
console.log(cnt);
