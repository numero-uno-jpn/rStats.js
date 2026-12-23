const L={};for(const k of ["old","mid","new"]){L[k]=await import("../lib/"+k+".mjs");L[k].setWarningHandler?.(()=>{})}
let s=+process.argv[2]||11;const u=()=>(s=(s*48271)%2147483647)/2147483647,z=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(6.283185307*u());
const T0=Date.now();const cnt={};const ex=[];
const gens={int:(v)=>Math.round(v),tenth:v=>Math.round(10*v)/10,cont:v=>v,half:v=>Math.round(v*2)/2,few:v=>Math.round(v/4)*4,hundredth:v=>Math.round(100*v)/100};
const meths=["PaBa","PBequi","TS","PaBaLarge","Deming","LinReg","WLinReg"];
while(Date.now()-T0<48000){
 const g=Object.keys(gens)[Math.floor(u()*6)],n=[5,8,12,20,30,50][Math.floor(u()*6)],me=meths[Math.floor(u()*7)],out=u()<.2,sl=[1,1.1,.5,2][Math.floor(u()*4)];
 const x=[],y=[];for(let i=0;i<n;i++){const v=20+5*z();x.push(gens[g](v+z()));y.push(gens[g](sl*v+z()+(out&&u()<.1?20:0)))}
 const seed=1+Math.floor(u()*1e6),r={};
 for(const k in L){try{L[k].setSeed(seed);const q=L[k].mcreg(x,y,{methodReg:me,methodCi:"bootstrap",methodBootstrapCi:"BCa",nsamples:199});r[k]=q}catch(e){r[k]={err:e.message}}}
 const key=g+" "+me;const c=cnt[key]??={n:0,difold:0,difmid:0,outOld:0,outMid:0,outNew:0,err:0};c.n++;
 if(r.new.err!==r.old.err){ex.push([key,n,r.old.err,r.new.err])}
 if(r.new.err){c.err++;continue}
 const o=(q)=>["slope","intercept"].some(p=>{const[a,b]=q[p].confInt,e=q[p].estimate;return !(e>=a-1e-9&&e<=b+1e-9)});
 const j=q=>JSON.stringify([q.slope,q.intercept].map(p=>[p.estimate,...p.confInt].map(v=>v.toPrecision(9))));
 if(j(r.new)!==j(r.old))c.difold++;if(j(r.new)!==j(r.mid))c.difmid++;if(o(r.old))c.outOld++;if(o(r.mid))c.outMid++;if(o(r.new)){c.outNew++;if(ex.length<12&&(g==="cont"||!o(r.old)))ex.push([key,n,seed,j(r.new),j(r.old),JSON.stringify(x),JSON.stringify(y)])}
}
console.table(cnt);console.log(ex.map(e=>e.join(" | ").slice(0,900)).join("\n"));
