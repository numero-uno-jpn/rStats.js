import * as O from "./old.mjs"; import * as N from "./new.mjs";
const part=+process.argv[2]; let r=1000+part*77777; const u=()=>(r=(r*16807)%2147483647)/2147483647, g=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(2*Math.PI*u());
const c={n:0,better:0,big:0,worse:0,newfit:0,lost:0,choice:0,errO:0,errN:0},w=[];
for(let i=0;i<60;i++){const n=12+Math.floor(u()*40),m=u()<.5?1:4,p=8+u()*20,k=u()-.3,amp=u()<.5?10*u():0,sc=10**Math.floor(u()*7-3),q=u()*2;let l=60,b=0;
 const y=Array.from({length:n},(_,t)=>{b+=.2*g()*(q>1);l+=b+q*g()*.5+k;return sc*Math.max(1,l+amp*Math.sin(2*Math.PI*t/p)+(m>1?3*[1,-1,2,-2][t%4]:0)+g());});
 for(const model of [["AAN","MAN","ANN"][i%3],...(m>1?["AAA","MAM"]:["MMN"]),"ZZZ"])for(const d of[false,true]){const o={model,frequency:m,damped:d,allowMultiplicativeTrend:true};if(d&&model[1]==="N")continue;
  let a,z;try{a=O.ets(y,o);}catch(e){a=null;c.errO++;}try{z=N.ets(y,o);}catch(e){z=null;c.errN++;}
  c.n++;if(!a&&z)c.newfit++;if(a&&!z){c.lost++;w.push([o,y]);}
  if(a&&z){if(model==="ZZZ"){if(a.method!==z.method)c.choice++;const e=z.aicc-a.aicc;if(e>1e-6*Math.abs(a.aicc)+1e-6){c.worse++;w.push(["ZZZ",e,a.method,z.method]);}else if(e<-.02)c.better++;continue;}
   const e=z.loglik-a.loglik;if(e>.01)c.better++;if(e>1)c.big++;if(e<-1e-6){c.worse++;w.push([model,d,e]);}}}}
console.log(JSON.stringify(c),JSON.stringify(w.slice(0,4)).slice(0,400));
