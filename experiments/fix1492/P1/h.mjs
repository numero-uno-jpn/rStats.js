export function rng(s){return()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export const norm=r=>()=>Math.sqrt(-2*Math.log(r()+1e-300))*Math.cos(2*Math.PI*r());
console.warn=()=>{};
export const tr=f=>{try{return f()}catch(e){return 'ERR '+e.message}};
export function data(seed,n=200){const r=rng(seed*7+1),z=norm(r);const d={x:[],z:[],g:[],h:[],o:[],s:[],y:[]};
for(let i=0;i<n;i++){const x=z(),zz=Math.round(r()*200)/10,g='abc'[Math.floor(r()*3)],h='uv'[Math.floor(r()*2)],o=z()*.5,s='s'+Math.floor(r()*12);const u=r(),e=Math.log(u/(1-u));
const sg=Math.exp(.06*zz-.5);const l=.8*x+.05*zz+(g=='b'?.7:g=='c'?-.4:0)+o+e*sg+(+s.slice(1)-6)*.15; d.x.push(x);d.z.push(zz);d.g.push(g);d.h.push(h);d.o.push(o);d.s.push(s);d.y.push(l<-1?'1':l<0.6?'2':l<2?'3':'4')}return d}
