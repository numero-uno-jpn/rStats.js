import {N,O,rng,T,rel} from "./h.mjs";
export function gen(s,big){const R=rng(s);const G=big?10+R.i(20):4+R.i(8);const m=big?5+R.i(6):3+R.i(6);const y=[],x=[],g=[],f=[],z=[];
 const s0=R.u()*3,s1=R.u()*1.5,sx=2;
 for(let k=0;k<G;k++){const a=R.n()*s0,b=R.n()*s1;const mk=Math.max(2,m-R.i(3));for(let j=0;j<mk;j++){const xx=Math.round((R.n()*sx)*16)/16;x.push(xx);g.push("g"+k);f.push("abc"[(j+k)%3]);z.push(R.n());y.push(1+.5*xx+a+b*xx+R.n())}}return{y,x,g,f,z}}
if(process.argv[2]){
const [,,seeds,big]=process.argv;
for(const s of seeds.split(",").map(Number)){const d=gen(s,big);const form=["y ~ x + (x | g)","y ~ x * f + (x | g)","y ~ x + z + (x | g)","y ~ f + z + x + (x | g)"][s%4];
 console.log(s,form,"n",d.y.length,s%2?"ML":"REML");
 for(const c of [0,20,50,100,200,400,900,2000])console.log(" c",c,...[N,O].map(L=>{const r=T(()=>L.lmer(form,{...d,x:d.x.map(v=>v+c)},{REML:s%2===0}));return r.err??[(s%2?r.deviance:r.REMLcrit).toFixed(5),"sig",r.sigma.toFixed(4),"b",r.fixef[r.fixefNames.indexOf("x")].toFixed(4),r.singular].join(" ")+" |"}))}}
