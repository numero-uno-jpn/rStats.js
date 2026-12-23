import {N,M,O,rng,q} from "./h.mjs";import {cor,eig} from "./gen.mjs";
const pats={full3:[[0,1,2]],full4:[[0,1,2,3]],chain3:[[0,1],[1,2]],sep:[[0,1],[2,3]],ring4:[[0,1],[1,2],[2,3],[0,3]],tri1:[[0,1,2],[2,3]],once:[[0,1],[1,2],[0,1],[1,2],[0,1],[1,2],[0,1],[1,2],[0,1],[1,2],[0,2]],ring5:[[0,1],[1,2],[2,3],[3,4],[0,4]]};
const nm=Object.keys(pats),t0=Date.now();let c=0;const cnt={};
for(let s=+process.argv[2];s<+process.argv[3]&&Date.now()-t0<54000;s++){const u=rng(s*23+5),kn=nm[s%nm.length],P=pats[kn],J=Math.max(...P.flat())+1,m=8+Math.floor(u()*8),y=[],V=[],lv=[],st=[];
 const L=Array.from({length:J},(_,i)=>Array.from({length:i+1},()=>u.n()*.5));
 for(let i=0;i<m;i++){const z=L.map(()=>u.n());for(const l of P[i%P.length]){const v=.02+.1*u();y.push(+(L[l].reduce((a,b,c)=>a+b*z[c],0)+Math.sqrt(v)*u.n()).toFixed(3));V.push(+v.toFixed(3));lv.push(l);st.push(i);}}
 const o={random:"~ lv | st",struct:"UN",data:{lv:lv.map(l=>"L"+l),st:st.map(i=>"s"+i)},method:u()<.5?"ML":"REML"};const LL=g=>g["fit.stats"][o.method].ll;
 const say=(...a)=>console.log(s,kn,y.length,...a);const f=q(()=>N.rmaMv(y,V,o));if(f.err){say(f.err);continue;}c++;const ll=LL(f),w0=f.warnings;
 const inert=f.fixed.rho;const lam=eig(cor(J,f.rho))[0];
 // a
 if(inert.some(Boolean))for(const v of [.9,-1]){const g=q(()=>N.rmaMv(y,V,{...o,rho:f.rho.map((_,i)=>inert[i]?v:null)}));if(g.err||Math.abs(LL(g)-ll)>1e-6||Math.abs(g["fit.stats"].ML.AIC-f["fit.stats"].ML.AIC)>1e-5||g.rho.some((r,i)=>inert[i]&&r!==v))say("inert",v,g.err??LL(g)-ll,g.rho,g.warnings);}
 // b
 for(const dg of [2,3,4,99]){const r=f.rho.map(v=>dg===99?v:+v.toFixed(dg));const g=q(()=>N.rmaMv(y,V,{...o,rho:r}));if(g.err||LL(g)>ll+1e-6||(dg===99&&Math.abs(LL(g)-ll)>1e-6)||(dg===4&&LL(g)<ll-.1))say("back",dg,g.err??LL(g)-ll,JSON.stringify(f.rho),g.warnings.length);
  const kr=r.map((v,i)=>i%2?null:v);const h=q(()=>N.rmaMv(y,V,{...o,rho:kr}));if(h.err||LL(h)>ll+1e-6||(dg===99&&Math.abs(LL(h)-ll)>1e-6))say("back some",dg,h.err??LL(h)-ll,JSON.stringify(kr));}
 // g
 const pm=[3,1,4,0,2].filter(i=>i<J);const g=q(()=>N.rmaMv(y,V,{...o,data:{lv:lv.map(l=>"K"+pm[l]),st:o.data.st}}));if(g.err||Math.abs(LL(g)-ll)>1e-6)say("levels",g.err??LL(g)-ll);
 // f
 for(const st of["HCS","DIAG","CS"]){const h=q(()=>N.rmaMv(y,V,{...o,struct:st}));if(!h.err&&LL(h)>ll+1e-6&&!inert.some(Boolean))say("nested",st,LL(h)-ll);if(!h.err&&LL(h)>ll+1e-6)cnt["inert HCS higher"]=(cnt["inert HCS higher"]??0)+1;}
 // d
 for(const w of["tau2","rho"])for(let i=0;i<f[w].length;i++){if(f.fixed[w][i])continue;const e=f[w][i];const p=N.profileRmaMv(f,{[w]:i+1,xlim:w==="tau2"?[e,e+1]:e>0?[e-.5,e]:[e,e+.5],steps:2});const v=p.ll[w==="tau2"||e<=0?0:1];if(!(Math.abs(v-ll)<1e-6))say("profile at est",w,i+1,e,v-ll,"lam",lam.toExponential(1));}
}
console.log(c,cnt);
