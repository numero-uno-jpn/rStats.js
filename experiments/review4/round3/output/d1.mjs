import {L,N,O,M,js,t,u,z,short,seed} from "./common.mjs";
const near=(a,b,tol)=>{if(a===b||(Number.isNaN(a)&&Number.isNaN(b)))return true;return Math.abs(a-b)<=tol*(1e-3+Math.abs(b))};
const m0=process.argv[2]==="mid"?M:process.argv[2]==="old"?O:N;let cnt=0,bad={},shown={},errs={};seed(+(process.argv[3]??9));const T0=Date.now();
while(Date.now()-T0<40000){
 const n=5+Math.floor(u()*8),rg=3+Math.floor(u()*10),O0=[0,0,2000,45000][Math.floor(u()*4)];
 const line=u()<.35;const x=Array.from({length:n},()=>1+O0+Math.floor(u()*rg)),y=x.map(v=>line?v+1+(u()<.15?1:0):v+Math.floor(u()*4));
 const methodReg=["LinReg","WLinReg","Deming","WDeming","PaBa","PaBaLarge","TS"][Math.floor(u()*7)],mb=["tBoot","quantile","Student","BCa"][Math.floor(Math.pow(u(),2)*4)],methodCi=u()<.2?"nestedbootstrap":"bootstrap";
 const run=(k,ky=k)=>{m0.setSeed(cnt+1);const r=m0.mcreg(x.map(v=>v*k),y.map(v=>v*ky),{methodReg,methodCi,methodBootstrapCi:mb,nsamples:99,nnested:9});return {b0:r.intercept.estimate/ky,b1:r.slope.estimate*k/ky,l0:r.intercept.confInt[0]/ky,u0:r.intercept.confInt[1]/ky,l1:r.slope.confInt[0]*k/ky,u1:r.slope.confInt[1]*k/ky,s0:r.intercept.se/ky,s1:r.slope.se*k/ky}};
 cnt++;const a=t(()=>run(1));
 for(const k of [.1,1/3,1e-6,7]){const b=t(()=>run(k));
  if(typeof a==="string"||typeof b==="string"){errs[short(a,60)]=(errs[short(a,60)]??0)+1;if(typeof a!==typeof b){const key=methodReg+" err";bad[key]=(bad[key]??0)+1;if((shown[key]=(shown[key]??0)+1)<=1)console.log(key,js({x,y,k,mb,methodCi}),short(a),short(b))}continue}
  for(const f of Object.keys(a))if(!near(b[f],a[f],O0?1e-3:1e-6)){const key=[methodReg,methodCi,mb,O0?"org"+O0:"0"].join(" ");bad[key]=(bad[key]??0)+1;if((shown[key]=(shown[key]??0)+1)<=1)console.log(key,f,js({x,y,k,seed:cnt}),a[f],b[f]);break}}
}
console.log(cnt,bad,errs);
