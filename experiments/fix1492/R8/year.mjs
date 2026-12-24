import {rng} from "../r26/mixed/gen.mjs";console.warn=()=>{};
const v=process.argv[2],o=+process.argv[3],gl=process.argv[4]==="g",parms=process.argv[5].split(",");const L=await import(v==="fin"?"./fin.mjs":`../r26/lib/${v}.mjs`);
const R=rng(77);const d={y:[],b:[],year:[],z:[],g:[]};for(let g=0;g<12;g++){const a=R.n(),b=.3*R.n(),c=.5*R.n();for(let t=0;t<8;t++){const z=R.n();d.year.push(t-3.5+o);d.z.push(z);d.g.push("s"+g);const e=.2*(t-3.5)+.4*z+a+b*(t-3.5)+c*z;d.y.push(e+.8*R.n());d.b.push(R.u()<1/(1+Math.exp(-e))?1:0)}}
let t=performance.now();const m=gl?L.glmer("b ~ year + z + (year+z|g)",d,{family:"binomial"}):L.lmer("y ~ year + z + (year+z|g)",d);console.log(v,o,"fit",(performance.now()-t).toFixed(0)+"ms");
for(const p of parms){t=performance.now();const c=(gl?L.confintGlmer:L.confintLmer)(m,{signames:false,parm:p});console.log(v,o,p,c.lower[0],c.upper[0],(performance.now()-t).toFixed(0)+"ms",c.warnings.join())}
