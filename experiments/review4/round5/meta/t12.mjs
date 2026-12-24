// limits against plain rmaMv with the component fixed (library only)
import {N,M,O,rng,q} from "./h.mjs";
const S=(process.argv[4]??"SPEXP,SPGAU,SPLIN,SPSPH").split(",");const t0=Date.now();let c=0,bad=0;
for(let s=+process.argv[2];s<+process.argv[3]&&Date.now()-t0<54000;s++){const u=rng(s*19+5),k0=S[s%S.length],m=6+Math.floor(u()*6),J=3,sig=u()<.6;
 const y=[],V=[],x=[],st=[],lv=[];for(let i=0;i<m;i++){const b=u.n()*.5;for(let l=0;l<J;l++){if(u()<.2)continue;const v=.02+.1*u();lv.push(l);st.push(i);x.push(+(u()*10).toFixed(1));y.push(+(b*sig+.6*Math.sin(x.at(-1))+Math.sqrt(v)*u.n()).toFixed(3));V.push(+v.toFixed(3));}}
 const data={x,reg:st.map(i=>"r"+i%2),st:st.map(i=>"s"+i),lv:lv.map(l=>"L"+l)};const method=u()<.5?"ML":"REML";const [a1,a2]=k0.split("+");
 const o={random:a2?["~ x | reg","~ lv | st"]:sig?["~ x | reg","~ 1 | st"]:"~ x | reg",struct:a2?[a1,a2]:a1,data,method};
 const f=q(()=>N.rmaMv(y,V,o));if(f.err){console.log(s,k0,f.err);continue;}const L=g=>g["fit.stats"][method].ll,ll=L(f),cut=ll-1.920729410347062;
 for(const w of a2?["tau2","gamma2"]:["tau2",...(sig?["sigma2"]:[])]){const ix=0;const r=N.confintRmaMv(f,{[w]:1}).random[0];c++;
  for(const e of["ci.lb","ci.ub"]){if(!isFinite(r[e])||r[e]===0)continue;const fx=x=>L(N.rmaMv(y,V,{...o,[w]:f[w].map((_,i)=>i?null:x)}))-cut;const d=fx(r[e]);
   if(d>1e-4){bad++;// true limit by bisection with plain fits
    let lo=e==="ci.lb"?0:r[e],hi=e==="ci.lb"?r[e]:r[e]*2;if(e==="ci.ub")while(fx(hi)>0&&hi<1e6)hi*=2;else if(fx(0)>0)hi=0;for(let i=0;i<14&&hi>0;i++){const mid=(lo+hi)/2;const p=fx(mid)>0;if((e==="ci.lb")===p)hi=mid;else lo=mid;}
    const g=q(()=>O.rmaMv(y,V,o));const or=g.err?null:O.confintRmaMv(g,{[w]:1}).random[0][e];console.log(s,k0,sig,y.length,method,w,"est",f[w][0].toFixed(4),e,r[e].toFixed(5),"above cut by",d.toFixed(4),"right",((lo+hi)/2).toFixed(5),"old",or?.toFixed(5),"dll old",g.err?g.err:(L(g)-ll).toFixed(5));}}}}
console.log(c,bad);
