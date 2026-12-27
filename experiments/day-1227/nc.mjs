import * as O from "../n8/fixed.mjs"; import * as N from "../n8/nls.mjs";
let r=+process.argv[2]*7919+1;const u=()=>(r=(r*16807)%2147483647)/2147483647,g=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(2*Math.PI*u());
const M=[["y ~ a * x / (b + x)",()=>({a:5+9*u(),b:.5+2*u()}),(p,x)=>p.a*x/(p.b+x)],["y ~ a / (1 + exp((b - x) / c))",()=>({a:5+9*u(),b:3+4*u(),c:.4+u()}),(p,x)=>p.a/(1+Math.exp((p.b-x)/p.c))],["y ~ a * exp(-b * x)",()=>({a:5+9*u(),b:.1+u()*.5}),(p,x)=>p.a*Math.exp(-p.b*x)]];
const c={n:0,errO:0,errN:0,gain:0,lost:0,same:0,moved:0,worst:0},msg={};
const t0=Date.now();
while(Date.now()-t0<25000){const [f,q,h]=M[c.n%3],p=q(),n=8+Math.floor(u()*400*u()),sd=10**(-3*u());const x=Array.from({length:n},()=>+(.1+10*u()).toFixed(1)),y=x.map(v=>h(p,v)+sd*g());
 const st=Object.fromEntries(Object.entries(p).map(([k,v])=>[k,v*(.7+.7*u())]));let a,b;c.n++;
 try{a=O.nls(f,{x,y},{start:st});}catch(e){a=null;c.errO++;msg[e.message.slice(0,40)]=(msg[e.message.slice(0,40)]??0)+1;}try{b=N.nls(f,{x,y},{start:st});}catch(e){b=null;c.errN++;}
 if(!a&&b){c.gain++;}if(a&&!b)c.lost++;if(a&&b){const d=Math.max(...Object.keys(p).map(k=>Math.abs(a.coefficients[k]/b.coefficients[k]-1)));if(d===0)c.same++;else{c.moved++;c.worst=Math.max(c.worst,d);}}}
console.log(JSON.stringify(c),JSON.stringify(msg));
