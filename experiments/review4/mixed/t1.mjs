import {N,O,rng} from "./h.mjs";
// timing
const R=rng(3);const d={y:[],x:[],g:[],z:[]};for(let k=0;k<12;k++){const a=R.n(),b=R.n()*.6;for(let j=0;j<8;j++){const u=R.n();d.x.push(u);d.g.push("g"+k);d.z.push(R.n());d.y.push(+(R.u()<1/(1+Math.exp(-a-.5*u-b*u))))}}
for(const [c,u] of [[0,1],[100,1],[2000,1],[45000,1],[0,1e6]])for(const [n,L] of [["new",N],["old",O]])for(const f of ["y ~ x + (x | g)","y ~ x + z + (1 | g)"]){const t=performance.now();let r;try{r=L.glmer(f,{...d,x:d.x.map(v=>(v+c)*u)},{family:"binomial"});r=[r.logLik.toFixed(6),(r.coefTable.stdError[1]*u).toFixed(5),r.singular,r.warnings.length]}catch(e){r=e.message.slice(0,60)}console.log(c,u,n,f,r,(performance.now()-t).toFixed(0)+"ms")}
