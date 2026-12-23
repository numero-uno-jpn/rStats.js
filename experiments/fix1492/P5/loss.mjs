// rq against the least loss over all elemental subsets: origins, units, tau, weights, ties, methods.
// node loss.mjs <new bundle> <old bundle> [seconds] [first seed]
import{rng,norm,brute}from'../../review4/robustreg/lib.mjs';
const[N,O]=[await import(process.argv[2]),await import(process.argv[3])],secs=+(process.argv[4]??25);
const T0=Date.now(),c={};let shown=0,unverified=0,sets=0,worst=0;
for(let s=+(process.argv[5]??1);Date.now()-T0<secs*1000;s++){sets++;const r=rng(s*15485863);const kind=Math.floor(r()*6),p=[2,3,3,3,4,3][kind],n=p+2+Math.floor(r()*(13-p)),tied=r()<.6;
const v=()=>tied?Math.floor(r()*5):Math.round(norm(r)*100)/100;const a=Array.from({length:n},v),z=a.map(()=>Math.floor(r()*2)),y0=a.map(q=>q+v());
// origin and unit: ordinary, years, Excel dates, days, epoch ms, 1e-6 and 1e6 units
const [sh,sc,nm]=[[0,1,'0'],[0,1e-6,'1e-6'],[0,1e6,'1e6'],[2000,1,'year'],[45000,1,'serial'],[2.46e6,1,'julian'],[17000,864e5,'epoch ms'],[2000,1e6,'2e9'],[2000,1e-6,'year 1e-6']][Math.floor(r()*9)];
const ys=[1,1e-6,1e6][Math.floor(r()*3)],yo=[0,0,2000][Math.floor(r()*3)];
const x=a.map(q=>(q+sh)*sc),y=y0.map(q=>(q+yo)*ys),w=r()<.4?a.map(()=>[1,2,3,.5][Math.floor(r()*4)]):null,tau=[.1,.25,.5,.75,.9,r()][Math.floor(r()*6)];
const f=['y~x','y~x+z','y~x+I(x^2)','y~x+I(x^2)','y~x*z','y~x+z'][kind];// the square as it is rounded in x*x, about the origin: at 2.46e6 its rounding is 1e-3 of a unit
const sq=x.map(q=>(q*q)/sc/sc-sh*sh-2*sh*(q/sc-sh));const X=a.map((q,i)=>[[1,q],[1,q,z[i]],[1,q,sq[i]],[1,q,sq[i]],[1,q,z[i],q*z[i]],[1,q,z[i]]][kind]);
const W=w??a.map(()=>1),{best}=brute(X,y0,W,tau);if(!isFinite(best))continue;const size=y0.reduce((m,q)=>m+Math.abs(q),0)*ys;
const q=(L,m)=>{try{const g=L.rq(f,{x,y,z},{tau,method:m,...(w?{weights:w}:{})});const d=g.rho/ys-best;if(L===N&&g.warnings.some(t=>/verified/.test(t)))unverified++;// (and the rounding of the fitted values: a coefficient of 1e7 for y near 5)
const cf=Object.values(g.coefficients),rd=16*2**-52*x.reduce((m,q,i)=>m+W[i]*[1,q,kind===2||kind===3?q*q:kind===0?0:z[i],q*z[i]].slice(0,p).reduce((t,u,j)=>t+Math.abs(u*cf[j]),0),0)/ys;const bad=d>1e-9*Math.max(best,1e-3*size/ys)+rd;if(L===N&&!bad)worst=Math.max(worst,d/Math.max(best,1e-3*size/ys));return bad?(g.warnings.some(t=>/verified/.test(t))?'not min, warned':'NOT MIN'):'ok'}catch(e){return 'ERR '+e.message.slice(0,45)}};
for(const m of['br','fn']){const k=m+' '+nm+' '+(kind===2||kind===3?'quadratic':kind===4?'product':'linear')+': new '+q(N,m)+' | old '+q(O,m);c[k]=(c[k]??0)+1;if(!/new ok/.test(k)&&!/new ERR singular/.test(k)&&shown++<6)console.log(s,k,JSON.stringify({f,x,y,z,w,tau}),best)}}
console.log('fits of the new bundle with the warning not verified:',unverified);console.log(sets,'sets; largest accepted excess',worst);const t={};for(const k in c){const g=k.replace(/^(\S+) .*?: new/,'$1 all: new');t[g]=(t[g]??0)+c[k]}console.log(t);for(const k in c)if(!/new ok/.test(k))console.log(k,c[k]);
