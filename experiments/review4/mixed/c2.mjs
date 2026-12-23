import {N,O,rng,T} from "./h.mjs";
const R=rng(5);const d={y:[],x:[],g:[],f:[],w:[]};for(let k=0;k<8;k++){const a=R.n();for(let j=0;j<6;j++){const x=R.n();d.x.push(x);d.g.push("g"+k);d.f.push("abc"[j%3]);d.w.push(1);d.y.push(Math.exp(.3*(a+.4*x+R.n()))) }}
d.w[4]=0;d.f[4]="zz";d.w[20]=0;d.x[20]=4;
const c=Object.fromEntries(Object.entries(d).map(([k,v])=>[k,v.filter((_,i)=>d.w[i]>0)]));
for(const [n,L] of [["new",N],["old",O]])for(const [nm,D] of [["w0",d],["rem",c]]){for(const [m,ff] of [["lmer",()=>L.lmer("y ~ x+f + (1|g)",D,{weights:"w"})],["glmer",()=>L.glmer("y ~ x+f + (1|g)",D,{weights:"w",family:"Gamma",link:"log"})],["lm",()=>L.lm("y ~ x+f",D,{weights:"w"})],["glm",()=>L.glm("y ~ x+f",D,{weights:"w",family:"Gamma",link:"log"})]]){const r=T(()=>{const f=ff();const s=L.emmSummary(L.emmeans(f,"f"));return JSON.stringify([s.data.f,s.data.emmean?.map(v=>+v.toFixed(5)),s.data.SE.map(v=>+v.toFixed(5))])});const ls=m==="lmer"?T(()=>{const q=L.lsMeans(ff());return JSON.stringify([q.terms,q.estimate])}):"";console.log(n,nm,m,r.err??r,ls.err??ls)}}
// predictions for a 'zz' row
const f=T(()=>N.lmer("y ~ x+f + (1|g)",d,{weights:"w"}));console.log(f.fixefNames,f.messages,N.lmerPredict(f).fit.slice(3,6),f.fitted.slice(3,6),T(()=>N.lmerPredict(f,{newdata:{x:[0,0],f:["a","zz"],g:["g0","g0"]}})));
