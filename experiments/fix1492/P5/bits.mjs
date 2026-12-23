// ordinary data: the results of the new bundle against the old one, to the bit. node bits.mjs <new> <old>
import{rng,norm,brute}from'../../review4/robustreg/lib.mjs';
const[N,O]=[await import(process.argv[2]),await import(process.argv[3])],c={},eg={};
const same=(k,f,e)=>{const go=L=>{try{return JSON.stringify(f(L))}catch(q){return'ERR '+q.message}};const a=go(N),b=go(O);const v=a===b?'same':/^ERR/.test(b)?'old error':'DIFFERENT';c[k+': '+v]=(c[k+': '+v]??0)+1;if(v==='DIFFERENT'&&!eg[k])eg[k]=[a.slice(0,300),b.slice(0,300),JSON.stringify(e)?.slice(0,300)]};
for(let s=1;s<700;s++){const r=rng(s*32452843),n=10+Math.floor(r()*50),tied=s%2===0,v=()=>tied?Math.floor(r()*6):norm(r)*3+10,x=Array.from({length:n},v),z=x.map(()=>Math.floor(r()*3)),y=x.map(a=>a+v()),tau=[.1,.25,.5,.75,.9,.37][s%6];
for(const method of['br','fn'])for(const f of['y~x','y~x+z','y~x*z','y~x+I(x^2)'])for(const w of[undefined,x.map((_,i)=>1+i%3)])same('rq '+method+(tied?' tied':''),L=>{const g=L.rq(f,{x,y,z},{tau,method,...(w?{weights:w}:{})});return[g.coefficients,g.rho,g.warnings]},{f,x,y,z,tau,w});
if(!tied)same('rank limits, no ties',L=>L.rqSummary(L.rq('y~x+z',{x,y,z},{tau})).coefficients);same('nid'+(tied?' tied':''),L=>L.rqSummary(L.rq('y~x+z',{x,y,z},{tau}),{se:'nid'}).coefficients)}
for(let s=1;s<500;s++){const r=rng(s*7907),n=10+Math.floor(r()*10),x=Array.from({length:n},(_,i)=>.2+i*.6),y=x.map(a=>2+5*Math.exp(-.6*a)+.4*norm(r));const o={algorithm:'port',start:{a:3,b:4,k:.45},lower:{a:[-Infinity,2.2,0][s%3],b:0,k:0},upper:{a:Infinity,b:[Infinity,4.2][s%2],k:[Infinity,.5][s%2]}};
same('nls port',L=>{const g=L.nls('y~a+b*exp(-k*x)',{x,y},o);return[g.coefficients,g.iterations]});if(s<150)same('nlsConfint',L=>L.nlsConfint(L.nls('y~a+b*exp(-k*x)',{x,y},{start:{a:2,b:5,k:.6}})).values)}
for(const k of Object.keys(c).sort())console.log(k,c[k]);for(const k in eg)console.log(k,...eg[k]);
