const F=process.argv[2]??"cur"; setTimeout(()=>process.exit(9),100000).unref();
const M=await import(F==="cur"?"./cur.mjs":"../r11/lib/"+F+".mjs"); const O=await import("../r11/lib/old.mjs");
for(const m of [M,O])m.setWarningHandler?.(()=>{});
let s=+(process.argv[3]??7);const u=()=>(s=(s*48271)%2147483647)/2147483647,z=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(6.283185307179586*u());
const T0=Date.now(),tab={},sh={};
while(Date.now()-T0<(+(process.argv[4]??45))*1000){
 const n=5+Math.floor(u()*(u()<.3?25:9)),org=[0,0,20,450,45000][Math.floor(u()*5)],w=[3,8,40][Math.floor(u()*3)],k=[1,1,2,-1][Math.floor(u()*4)];
 const x=Array.from({length:n},()=>1+org+Math.floor(u()*w)),nz=[0,0,1,3][Math.floor(u()*4)];
 const y=x.map(v=>Math.max(1,(k<0?w+org+2-v+org:k*v)+Math.round(nz*z())));
 const methodReg=["LinReg","WLinReg","Deming","WDeming","PaBa","PaBaLarge","TS","PBequi"][Math.floor(u()*8)],methodCi=u()<.5?"nestedbootstrap":"bootstrap",methodBootstrapCi=["quantile","Student","BCa","tBoot"][Math.floor(u()*4)];
 if(methodBootstrapCi==="tBoot"&&methodCi==="bootstrap"&&!["LinReg","WLinReg","Deming"].includes(methodReg))continue;
 const sd=Math.floor(u()*1e6);
 const f=(m,q)=>{try{m.setSeed(sd);const r=m.mcreg(x.map(v=>v*q),y.map(v=>v*q),{methodReg,methodCi,methodBootstrapCi,nsamples:99,nnested:8,threshold:1e-9,iterMax:300});return [...r.slope.confInt,...r.intercept.confInt.map(v=>v/q)]}catch(e){return "E:"+e.message.slice(0,60)}};
 const a=f(M,1),key=[methodReg,methodCi.slice(0,4),methodBootstrapCi].join(" ");const t=tab[key]??={n:0,unit:0,newerr:0};t.n++;
 const sc=Math.max(...x,...y);
 const tol=[1,1,sc,sc].map(v=>1e-6*v);
 const same=(a,b)=>typeof a==="string"||typeof b==="string"?a===b:a.every((v,i)=>Object.is(v,b[i])||v===b[i]||Math.abs(v-b[i])<=Math.max(tol[i],1e-6*Math.abs(v)));
 for(const q of [1,.1,1/3,1e-6,7]){const b=q===1?a:f(M,q);if(!same(a,b)){t.unit++;if((sh[key]=(sh[key]??0)+1)<=2)console.log("UNIT",key,q,JSON.stringify({x,y,sd}),JSON.stringify(a),JSON.stringify(b));break}
  const o=f(O,q);if(typeof b==="string"&&typeof o!=="string"&&o.every(Number.isFinite)){t.newerr++;if((sh[key+"e"]=(sh[key+"e"]??0)+1)<=1)console.log("NEWERR",key,q,JSON.stringify({x,y,sd}),b,JSON.stringify(o));break}}
}
let N=0,U=0,E=0;for(const k of Object.keys(tab).sort()){const t=tab[k];N+=t.n;U+=t.unit;E+=t.newerr;if(t.unit||t.newerr)console.log(k,JSON.stringify(t))}console.log({N,U,E});
