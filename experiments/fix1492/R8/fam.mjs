import {prep} from "./struct.mjs";import {rng} from "../r26/mixed/gen.mjs";import {readFileSync} from "fs";const L=await import("./base.mjs");
const sets=["pol.json","named.json"].flatMap(f=>JSON.parse(readFileSync(f))).filter(e=>!["100032","100210","330014","330034","140123","240066","250094","350132","120194"].includes(String(e.s))).map(e=>({e,...prep(e)}));
const lu=(r,a,b)=>a*(b/a)**r.u();
const line=(r,v,w)=>{const a=(r.u()-.5)*Math.PI;return[v*Math.cos(a),v*Math.sin(a),v*w]};
const fam={rand:r=>{const e=10**(r.u()*3.5-.8);return Array.from({length:6},()=>e*r.n()*(r.u()<.25?0:1)*Math.exp(r.n()))},
 dd:r=>[lu(r,.2,500),0,lu(r,.2,500),lu(r,.2,500),0,lu(r,.2,500)],
 line0:r=>[...line(r,lu(r,.5,300),0),...line(r,lu(r,.5,300),0)],line1:r=>[...line(r,lu(r,.5,300),.1),...line(r,lu(r,.5,300),.1)],line3:r=>[...line(r,lu(r,.5,300),.3),...line(r,lu(r,.5,300),.3)],
 same0:r=>{const v=lu(r,.5,300);return[...line(r,v,0),...line(r,v,0)]},same2:r=>{const v=lu(r,4,64);return[...line(r,v,.2),...line(r,v,.2)]},big0:r=>[...line(r,lu(r,30,300),0),...line(r,lu(r,30,300),0)],oneline:r=>[...line(r,lu(r,.5,300),0),...(z=>[z,0,z])(lu(r,.5,300))]};
const N=400;console.log("set".padEnd(8),Object.keys(fam).map(k=>k.padStart(8)).join(""),"  hits per",N);
for(const {e,n,c,shift} of sets){const o=[];for(const k in fam){const r=rng(5);let h=0;for(let j=0;j<N;j++){const q=L.G.descend(c,fam[k](r),[],x=>x);if(q&&q.f+shift<e.best+.02)h++}o.push(String(h).padStart(8))}console.log(String(e.s).padEnd(8),o.join(""))}
