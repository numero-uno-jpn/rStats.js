import { fitModel } from "./x.mjs";
const part=+process.argv[2], parts=+process.argv[3], N=+process.argv[4];
let r=1; const u=()=>(r=(r*16807)%2147483647)/2147483647, g=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(2*Math.PI*u());
const kinds={
 cyc:()=>{const p=8+u()*20,k=.3*u();return Array.from({length:40},(_,i)=>80+12*Math.sin(2*Math.PI*i/p)+i*k+g());},
 walk:()=>{let l=100,b=0;return Array.from({length:40},()=>{b+=.5*g();l+=b;return l+g();});},
 level:()=>{let l=100;return Array.from({length:40},()=>{l+=2*g();return l+2*g();});},
 trend:()=>{const k=u();return Array.from({length:40},(_,i)=>50+k*i+3*g());},
 seas:()=>{const s=[0,5,-3,-2].map(v=>v*(1+u()));let l=100;const q=u()*1.5;return Array.from({length:40},(_,i)=>{l+=g()+.3;s[i%4]+=q*g();return l+s[i%4]+.5*g();});}};
const specs={AAN:["A","A","N",0],AAdN:["A","A","N",1],MAN:["M","A","N",0],MMN:["M","M","N",0],ANA:["A","N","A",0],AAA:["A","A","A",0],AAdA:["A","A","A",1],MAM:["M","A","M",0]};
const h=(n,k)=>n.includes(k);
const grid=n=>{const o=[];for(const a of[.05,.3,.6,.95])for(const b of h(n,"beta")?[.02,.5,.95]:[0])for(const c of h(n,"gamma")?[.02,.5,.95]:[0])for(const p of h(n,"phi")?[.82,.97]:[0])o.push({alpha:a,beta:a*b,gamma:(1-a)*c,phi:p});return o;};
const pick=(n,k)=>{const f=globalThis.OBJ;return grid(n).map(e=>[f(e),e]).filter(v=>Number.isFinite(v[0])).sort((a,b)=>a[0]-b[0]).slice(0,k).map(v=>v[1]);};
const base=n=>[...(h(n,"beta")?[{alpha:.9,beta:.8},{alpha:.5,beta:.4}]:[]),...(h(n,"gamma")?[{alpha:.1,beta:.05,gamma:.8}]:[])];
const sets={
 p1:n=>[...base(n),...(h(n,"phi")?[{alpha:.5,beta:.05,phi:.82}]:[])],
 p2:n=>[...base(n),...(h(n,"phi")?[{alpha:.1,beta:.05,phi:.82},{alpha:.9,beta:.8,phi:.82}]:[])],
 s3:n=>pick(n,3), s5:n=>pick(n,5),
 bs2:n=>[...(h(n,"beta")?[{alpha:.9,beta:.8}]:[]),...pick(n,2)]};
const out=[];let id=0;
for(const [k,f] of Object.entries(kinds))for(let i=0;i<N;i++){const y=f();if(id++%parts!==part)continue;
 for(const [sn,[e,t,s,d]] of Object.entries(specs)){if(s!=="N"&&k!=="seas")continue;
  const o={k,sn};for(const [nm,fn] of Object.entries(sets)){globalThis.EXTRA=fn;const t0=performance.now();const q=fitModel(y,{error:e,trend:t,season:s,damped:!!d,m:s==="N"?1:4});if(y.some(v=>v<=0)&&e+t+s!=='AAN'&&(e+t+s).includes('M'))o.neg=1;o[nm]=[q?q.filter.lik:1e9,performance.now()-t0];}out.push(o);}}
console.log(JSON.stringify(out));
