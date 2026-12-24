import {L,run,rng,norm,J,S} from "./h.mjs";
const bad={};const ex=[];const r=rng(61);
for(let it=0;it<150;it++){const n=4+it%7;const x=Array.from({length:n},()=>4+Math.floor(r()*3)),y=x.map(z=>z-(r()<.7?1:Math.floor(r()*4)));
 for(const u of [.1,1/3,1e-3,100]){const f=(m,u)=>run(()=>{m.setSeed(7);const q=m.bootTTOST(x.map(z=>+(z*u).toPrecision(12)),y.map(z=>+(z*u).toPrecision(12)),{paired:true,eqb:u,R:999,bootCi:"stud"});return {p:q.pValue,raw:q.raw.confInt.map(z=>z/u),smd:q.smd.confInt,w:q.warnings}});
  const a=f(L.new,1),b=f(L.new,u);if(typeof a==="string"||typeof b==="string"){if(a!==b)ex.push([n,"err",a,b]);continue}
  for(const k of ["raw","smd"]){const d=Math.max(...a[k].map((z,i)=>Object.is(z,b[k][i])?0:Math.abs(z-b[k][i])));if(!(d<1e-5)){const kk=`n${n} ${k}`;bad[kk]=(bad[kk]??0)+1;if(n>=5)ex.push([n,k,u,J(x),J(y),J(a),J(b),"old1",J(f(L.old,1)),"oldu",J(f(L.old,u)),"midu",J(f(L.mid,u))])}}}}
console.log(bad);ex.sort((a,b)=>b[0]-a[0]);console.log(ex.slice(0,5).map(e=>e.join("  ")).join("\n"));
