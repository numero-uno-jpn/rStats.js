// n larger ordinary: switches/ warnings only for n 20..3000 stats none; compare fitted old
import {old,nw,seed,u,z,gens,ref,dot} from "./lib.mjs";
gens.lognorm1=n=>Array.from({length:n},()=>Math.exp(z()));gens.gamma=n=>Array.from({length:n},()=>-Math.log(u()*u()));gens.mix=n=>Array.from({length:n},()=>u()<.5?z():z()+8);gens.t3=n=>Array.from({length:n},()=>z()/Math.sqrt((z()**2+z()**2+z()**2)/3));gens.datetime=n=>Array.from({length:n},()=>45000+Math.floor(365*u()));gens.sorted15=n=>Array.from({length:n},()=>Math.round(u()*20)*.5+20);
seed(+process.argv[2]||3);const T={};const t0=Date.now();
while(Date.now()-t0<55000)for(const g in gens)for(const n of [20,30,60,200,600]){if(n===600&&u()<.7)continue;for(const cls of ["s.3-1","s.1-.2"]){const span=cls==="s.3-1"?[.3,.5,.667,.75,1][Math.floor(5*u())]:[.1,.15,.2][Math.floor(3*u())];const degree=Math.floor(3*u()),family=u()<.6?"gaussian":"symmetric";
const x=gens[g](n),y=x.map(v=>50+Math.sin(v)+z()),o={span,degree,family,statistics:"none"};if(new Set(x).size<2)continue;
let a,b;try{a=old.loess(x,y,o);b=nw.loess(x,y,o)}catch(e){console.log(g,n,JSON.stringify(o),e.message);continue}
const R=Math.max(...y)-Math.min(...y),t=T[g+" "+cls]??={c:0,sw:0,swNoNaN_n:[],unc:0,uncEx:"",nan:0,dif:0,med:[]};t.c++;
const d=Math.max(...a.fitted.map((v,i)=>Math.abs(v-b.fitted[i])))/R;if(b.surface==="direct"){t.sw++;if(!b.fitted.some(v=>v!==v))t.swNoNaN_n.push(n+(family[0])+degree+":"+d.toFixed(3))}if(b.warnings.some(s=>/uncertain/.test(s))){t.unc++;t.uncEx+=n+",d"+degree+",s"+span+" "}if(b.fitted.some(v=>v!==v))t.nan++;if(!(d<1e-3)){t.dif++;t.med.push(+d.toFixed(3))}
}}
for(const k in T){const t=T[k];console.log(k,"n",t.c,"sw",t.sw,t.swNoNaN_n.slice(0,7).join(" "),"| unc",t.unc,t.uncEx.slice(0,70),"| nan",t.nan,"| dif",t.dif,t.med.slice(0,8).join(" "))}
