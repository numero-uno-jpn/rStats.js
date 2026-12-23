// UN or GEN beside a spatial term: the profile of one component and its limits, this code against one with the full search at every
// point (isCostly false). node sp.mjs now full seconds firstSeed
import*as R from"../Q8/ref.mjs";const L=[];for(const p of process.argv.slice(2,4)){const m=await import(p);m.setWarningHandler?.(()=>{});L.push(m)}
const T0=Date.now(),c={n:0,limits:0,off:0,lower:0,higher:0,above:0},ms=[0,0];for(let s=+process.argv[5];Date.now()-T0<+process.argv[4]*1000;s++){const r=R.rng(s*53),y=[],v=[],b=[],o=[],g=[],x=[];const i=(a,b)=>a+Math.floor(r()*(b-a+1));for(let q=0;q<8;q++){const u=R.norm(r)*.3;for(let j=0;j<3;j++){const w=.02+.05*r();y.push(u+.3*R.norm(r)+Math.sqrt(w)*R.norm(r));v.push(w);b.push("pqr"[i(0,2)]);o.push("s"+q);g.push("g"+i(1,5));x.push(j)}}
 const f=L.map(m=>m.rmaMv(y,v,{random:["~ x | o","~ b | g"],struct:[["SPGAU","SPEXP","CAR"][s%3],"UN"],data:{x,o,b,g}}))[0];if(f.fixed.phi.some(Boolean))continue;const q=[{rho:1},{phi:1+s%3},{tau2:1},{gamma2:1+s%3}][s%4];c.n++;
 const res=L.map((m,k)=>{const t=performance.now();const a=m.confintRmaMv(f,q).random[0],p=m.profileRmaMv(f,{...q,steps:8});ms[k]+=performance.now()-t;return[a,p]});
 for(const e of["ci.lb","ci.ub"]){c.limits++;const[a,b]=res.map(z=>z[0][e]);if(!(a===b||Math.abs(a-b)<1e-6*Math.max(1e-3,Math.abs(b)))){c.off++;console.log(s,f.struct+"",JSON.stringify(q),e,a,"full",b,res[0][0].estimate)}}
 res[0][1].ll.forEach((a,z)=>{const b=res[1][1].ll[z];if(a>res[0][1].llMax+1e-6)c.above++;if(a<b-2e-7)c.lower++;else if(a>b+2e-7)c.higher++})}
console.log(JSON.stringify(c),"ms",ms.map(z=>(z/c.n)|0).join(" v "));process.exit(0)
