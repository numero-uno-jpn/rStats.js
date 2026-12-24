import {M,rng,exact,st} from "./h.mjs";
// direct: new vs exact
let tot=0,bad=[],high=0,hiEx=[];const N=M.new,O=M.old;
for(let s=1;s<=1500;s++){const r=rng(s);const n=10+Math.floor(r.u()*50);const kind=s%6;const gap=10**(r.u()*3);
 const x=Array.from({length:n},(_,i)=>kind==0?r.u()*10:kind==1?Math.round(r.u()*9):kind==2?(i%3)*gap+r.u():kind==3?Math.exp(1.5*r.z()):kind==4?i:[0,1,3,10,30,100][i%6]+r.z()*.01);
 const f=v=>20+3*Math.sin(v);const y=x.map(v=>f(v)+.5*r.z());const w=r.u()<.4?x.map(()=>.2+3*r.u()):x.map(()=>1);
 const o={span:[.2,.3,.5,.75,1,1.5][Math.floor(r.u()*6)],degree:Math.floor(r.u()*3),surface:"direct",weights:w,statistics:"none"};
 let q;try{q=N.loess(x,y,o)}catch(e){continue}
 const lo=Math.min(...x),hi=Math.max(...x);const nd=[...x,...Array.from({length:10},()=>lo+(hi-lo)*r.u())];const p=N.predictLoess(q,nd).fit;
 nd.forEach((v,i)=>{const e=exact(x.map(a=>[a]),y,w,[v],o);tot++;if(e.def)return;if(isNaN(e.v)&&isNaN(p[i]))return;
  const D=Math.abs(p[i]-e.v);if(e.g>100.001){high++;hiEx.push([s,kind,n,o.span,o.degree,+gap.toFixed(1),v,"g",e.g,"exact",e.v,"new",p[i],"truth",f(v),i<n?"DATA":"" ]);return}if(!(D<1e-5*(1+Math.abs(e.v))))bad.push([s,kind,n,o.span,o.degree,+gap.toFixed(1),v,"g",e.g,"exact",e.v,"new",p[i],"truth",f(v),i<n?"DATA":""])})}
console.log(tot,"mismatch g<=100",bad.length,"g>100",high);bad.slice(0,15).forEach(b=>console.log(st(b)));console.log("--");hiEx.filter((_,i)=>i%Math.ceil(hiEx.length/25)==0).forEach(b=>console.log(st(b)));
const d=hiEx.filter(b=>b[15]=="DATA");console.log("at data",d.length);d.slice(0,8).forEach(b=>console.log(st(b)));
const worse=hiEx.filter(b=>Math.abs(b[12]-b[14])>5+Math.abs(b[10]-b[14]));console.log("new worse",worse.length);worse.slice(0,8).forEach(b=>console.log(st(b)));
