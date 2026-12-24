// lmer global min vs dense multistart, small data, outliers, 3-column terms, crossed; compare with mid, old
import {New,Mid,Old,rng,tryit,refOf,multistart,critOf} from "./lib.mjs";
const [s0,s1]=process.argv.slice(2).map(Number);const t0=Date.now();const c={};const L=[];
for(let s=s0;s<s1&&Date.now()-t0<50000;s++){const r=rng(s*13+1);const kind=r.int(0,7);const OUT=r.u()<.5;const G=r.int(4,9),d={y:[],x:[],z:[],g:[],h:[],w:[]};const sl=[0,.5,3][r.int(0,2)],o=[0,30,2000][r.int(0,2)];const H=Array.from({length:4},()=>r.z());
 for(let g=0;g<G;g++){const a=r.z()*2*r.u(),b=sl*r.z(),m=r.int(2,6);for(let i=0;i<m;i++){const x=Math.round(r.z()*100)/100,h=r.int(0,3);d.x.push(x+o);d.z.push(Math.round(r.z()*100)/100);d.g.push("s"+g);d.h.push("h"+h);d.w.push(Math.round(100*(.1+3*r.u()))/100);d.y.push(Math.round((5+a+H[h]+(.5+b)*x+r.z())*100)/100);}}
 if(OUT){if(r.u()<.6)d.y[0]*=20;if(r.u()<.4)d.x[2]+=30;}
 const F=["y ~ x + (x | g)","y ~ x + z + (x + z | g)","y ~ x + (1 | g) + (1 | h)","y ~ x + (x || g)","y ~ x + (x | g) + (1 | h)","y ~ x + (1 | g/h)","y ~ z + (x | g)","y ~ x + (x + z || g)"][kind];const opt={REML:r.u()<.5,...(r.u()<.3?{weights:d.w}:{})};
 const f=tryit(()=>New.lmer(F,d,opt));const k=F+(OUT?" OUT":"");const q=c[k]??={N:0,err:0,worse:0,better:0,errNoReason:0};q.N++;
 {const at=critOf(f);if(!f.err){const rev=v=>v.slice().reverse();const forms=[["rows",Object.fromEntries(Object.entries(d).map(([k,v])=>[k,rev(v)])),opt.weights?{...opt,weights:rev(opt.weights)}:opt,0],["unit",{...d,x:d.x.map(v=>v*1000)},opt,/x \+/.test(F.split("(")[0])?1:0]];
 if(!F.includes("||")&&F!=="y ~ z + (x | g)")forms.push(["origin",{...d,x:d.x.map(v=>v+500)},opt,0]);for(const [name,D,O,p] of forms){const h=tryit(()=>New.lmer(F,D,O));const v=critOf(h)-(opt.REML&&p?2*Math.log(1000):0);if(!(Math.abs(v-at)<1e-4)){q.moved=(q.moved??0)+1;L.push([s,F,name,at,v]);}}}}
 const m=refOf(F,d,opt);const b=multistart(m.crit,m.nt,r,m.nt>4?12:15);const lib=critOf(f);
 const fin=b.all.filter(e=>Math.max(...e.x.map(Math.abs))<3e3).reduce((a,e)=>e.f<a.f?e:a,{f:Infinity});
 if(f.err){q.err++;const at=m.crit(Array.from({length:m.nt},(_,i)=>{let o=0;for(const K of m.Ts(Array(m.nt).fill(0)).map(T=>T.length)){for(let j=0;j<K;j++)for(let u=j;u<K;u++){if(o++===i)return u===j?1e4:0;}}}));if(/without bound|converge/.test(f.err)&&fin.f<at-1e-3){q.errNoReason++;L.push([s,F,o,opt.REML,!!opt.weights,"n",d.y.length,f.err.slice(0,70),"fin",fin.f,"at1e4",at]);}continue;}
 if(lib>fin.f+1e-4){q.worse++;L.push([s,F,o,opt.REML,!!opt.weights,OUT?"OUT":"plain","n",d.y.length,"lib",lib,"ref",fin.f,"mid",critOf(tryit(()=>Mid.lmer(F,d,opt))),"old",critOf(tryit(()=>Old.lmer(F,d,opt))),fin.x.map(v=>+v.toPrecision(4)).join(","),f.messages.join(";").slice(0,60)]);}else if(lib<b.f-1e-4)q.better++;}
console.table(c);for(const l of L)console.log(l.join(" "));
