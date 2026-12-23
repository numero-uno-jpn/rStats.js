// old against new on many harsh sets with one scalar effect: how often the fit changed, and whether it is ever worse
import {sets} from './crit.mjs';const [o,w,kind,a,b]=process.argv.slice(2);const O=await import(o),W=await import(w);
const T=f=>{try{return f()}catch(e){return e.message.slice(0,60)}};let same=0,up=0,down=0,other=0;const L=[];
for(let s=+a;s<=+b;s++){const {d,p2}=sets(kind,s);const f=`y ~ x${p2?' + x2':''} + (${s%4?'1':'0 + x'} | id)`,opt={REML:s%3!==0};const x=T(()=>O.lmer(f,d,opt)),y=T(()=>W.lmer(f,d,opt));
 if(typeof x==='string'||typeof y==='string'){if(x===y)same++;else{other++;L.push([s,x.logLik??x,y.logLik??y,y.theta??''])}continue}
 if(x.logLik===y.logLik&&x.theta[0]===y.theta[0])same++;else{(y.logLik>x.logLik?up++:down++);if(L.length<25)L.push([s,x.logLik.toFixed(4),y.logLik.toFixed(4),x.theta[0].toFixed(3),y.theta[0].toFixed(3),'n='+d.y.length])}}
console.log(kind,{same,up,down,other});for(const l of L.slice(0,12))console.log(...l);
