// user control starts and fixed values at random: UN and GEN, 3 and 4 levels. Every result is a correlation matrix with the
// fixed values; a fit is at least as high as every valid point drawn. node un4.mjs bundle seconds
import*as R from"./ref.mjs";const m=await import(process.argv[2]);m.setWarningHandler?.(()=>{});const T0=Date.now(),c={n:0,fits:0,none:0,bad:0,low:0,startLow:0};
const eig=(M)=>{let L=M.map(r=>r.map(()=>0)),lo=9;for(let j=0;j<M.length;j++)for(let i=j;i<M.length;i++){let s=M[i][j]+(i===j?1e-7:0);for(let q=0;q<j;q++)s-=L[i][q]*L[j][q];if(i===j){lo=Math.min(lo,s);L[j][j]=Math.sqrt(Math.max(s,1e-30))}else L[i][j]=s/L[j][j]}return lo};
for(let s=1;Date.now()-T0<+process.argv[3]*1000;s++){const r=R.rng(s*7919),J=s%2?4:3,D={id:[],inn:[]},y=[],v=[];for(let i=0;i<9;i++){const a=R.norm(r);for(let j=0;j<J;j++){if(r()<.1)continue;D.id.push("i"+i);D.inn.push("L"+j);v.push(.05+.1*r());y.push(a*(j%2?-1:1)*.6+R.norm(r)*.6)}}
 const P=J*(J-1)/2,o={random:"~ inn | id",struct:"UN",data:D,method:"ML"};const mat=q=>Array.from({length:J},(_,i)=>Array.from({length:J},(_,j)=>{if(i===j)return 1;const a=Math.min(i,j),b=Math.max(i,j);return q[a*J-a*(a+1)/2+b-a-1]}));
 const rho=Array.from({length:P},()=>r()<.5?null:+(2*r()-1).toFixed(2));if(rho.every(z=>z!==null))rho[0]=null;const ctl={rhoInit:rho.map(()=>2*r()-1)};c.n++;
 // is there a matrix with these values? the highest likelihood of random valid points
 let any=false,top=-1e9;for(let t=0;t<4000&&!any;t++)any=eig(mat(rho.map(z=>z??2*r()-1)))>1e-7;
 let f,g;try{f=m.rmaMv(y,v,{...o,rho});g=m.rmaMv(y,v,{...o,rho,control:ctl})}catch(e){c.none++;if(any||!/No correlation matrix/.test(e.message)){c.bad++;console.log(s,rho,"error though possible",e.message)}continue}
 c.fits++;for(const h of[f,g])if(eig(mat(h.rho))<0||h.rho.some((z,i)=>rho[i]!==null&&z!==rho[i])){c.bad++;console.log(s,"invalid",h.rho)}
 for(let t=0;t<30;t++){const q=rho.map((z,i)=>z??Math.max(-1,Math.min(1,f.rho[i]+.2*R.norm(r))));if(eig(mat(q))<1e-6)continue;top=Math.max(top,m.rmaMv(y,v,{...o,rho:q,tau2:f.tau2.map(z=>z*Math.exp(.2*R.norm(r)))})["fit.stats"].ML.ll)}
 const l=f["fit.stats"].ML.ll;if(top>l+1e-7){c.low++;console.log(s,"higher point",top-l)}if(g["fit.stats"].ML.ll<l-1e-5){c.startLow++;console.log(s,"start",g["fit.stats"].ML.ll-l)}}
console.log(JSON.stringify(c));process.exit(0)
