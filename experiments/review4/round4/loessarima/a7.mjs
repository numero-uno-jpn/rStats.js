import {M,rng,st} from "./h.mjs";
const T0=Date.now();let tn=0,to=0,diffsel=0,tot=0,bad=[];
const minroot=(c)=>{ // modulus via companion bounded: use poly eval of schur: scale test
 const st=(a)=>{a=a.slice();for(let k=a.length;k>0;k--){const r=a[k-1];if(!(Math.abs(r)<1))return false;const b=[];for(let i=0;i<k-1;i++)b.push((a[i]+r*a[k-2-i])/(1-r*r));a=b}return true};return c.length===0||st(c.map((v,i)=>v*1.01**(i+1)))};
for(let s=1;s<=60&&Date.now()-T0<52000;s++){const r=rng(s*53);const kind=s%6;const n=50+Math.floor(r.u()*50);const e=Array.from({length:n+1},()=>r.z());let y=[];let a=0,b=0;const ph=[.5,.97,0,.8,.3,.9][kind];let w=0;for(let t=0;t<n;t++){w=ph*w+e[t+1]+(kind==2?-.6:0)*e[t];if(kind==4||kind==1){a+=w;y.push(a)}else if(kind==5){a+=w;b+=a*.1;y.push(b)}else y.push(w)}const L=[0,100,45000][s%3];y=y.map((v,t)=>v+L+(kind==3?.3*t:0));
 const o={stepwise:false,approximation:false,maxOrder:4,seasonal:false};let f,g,t=performance.now();try{f=M.new.autoArima(y,{maxP:3,maxQ:3,...o})}catch(z){bad.push([s,"ERR",z.message]);continue}tn+=performance.now()-t;t=performance.now();try{g=M.old.autoArima(y,{maxP:3,maxQ:3,...o})}catch{}to+=performance.now()-t;tot++;
 const [p,q,,,,d]=f.arma;const sel=x=>x.arma[0]+","+x.arma[5]+","+x.arma[1]+(x.coefNames.some(c=>/drift|mean|intercept/.test(c))?"c":"");
 if(g&&sel(g)!==sel(f)){diffsel++;bad.push([s,kind,"L",L,"old",sel(g),g.aicc,"new",sel(f),f.aicc])}
 let best=1e9,bo;for(let i=0;i<=3;i++)for(let j=0;j<=3;j++)if(i+j<=4)for(const c of d<2?[0,1]:[0]){let h;try{h=M.new.forecastArima(y,{order:[i,d,j],includeMean:d==0&&!!c,includeDrift:d==1&&!!c})}catch(z){continue}const ar=h.coef.slice(0,i),ma=h.coef.slice(i,i+j);if(!minroot(ar)||!minroot(ma.map(v=>-v)))continue;if(h.aicc<best-1e-6){best=h.aicc;bo=[i,d,j,c,h.aicc]}}
 if(Math.abs(best-f.aicc)>.01)bad.push([s,kind,"L",L,"auto",sel(f),f.aicc,"best by hand",bo,(f.warnings??[]).map(z=>z.slice(0,40))])}
console.log(tot,"sel differs from old",diffsel,"time",tn,to);bad.forEach(z=>console.log(st(z)));
