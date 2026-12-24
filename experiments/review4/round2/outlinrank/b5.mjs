import {L,run,rng,norm,J,S} from "./h.mjs";import {profile} from "./b3.mjs";
const r=rng(77);const cnt={};const ex={};
for(let it=0;it<1500;it++){const n=5+Math.floor(r()*8),n2=r()<.5?n:5+Math.floor(r()*8);const k=[8,40,4000][it%3];const c=[0,2,4][Math.floor(r()*3)]*k;const sc=.4+r()*2;const x=Array.from({length:n},()=>Math.round(k*norm(r)+c)),y=Array.from({length:n2},()=>Math.round(k*sc*norm(r)+c));
 if(x.some(v=>v===0)||y.some(v=>v===0))continue;
 const p=profile(x,y);if(p.length<3)continue;
 // upward crossings: below<0 then >0 with zeros between -> intervals
 const ups=[];let last=null;for(const [a,b,z] of p){if(z<-1e-9)last=[b,b];else if(z>1e-9){if(last){ups.push([last[0],a]);}last=null}}
 for(const v of ["new","mid","old"]){const q=run(()=>L[v].ansariTest(x,y,{exact:false,confInt:true}));const e=typeof q==="string"?q:q.estimate;let c;if(typeof e==="string")c="err";else if(Number.isNaN(e))c="NaN,ups="+(ups.length>0);else if(ups.length===0)c="noup";else c=ups.some(([a,b])=>e>=a-3e-4-1e-6*a&&e<=b+3e-4)?"ok":"OFF";
 const key=v+" "+c;cnt[key]=(cnt[key]??0)+1;if(v==="new"&&(c==="OFF"||c==="NaN,ups=true"||c==="err"))(ex[c]??=[]).push(J([e,ups,x,y,q.warnings,p[0],p.at(-1)]))}}
console.log(cnt);for(const c in ex)console.log(c,ex[c].slice(0,3).join("\n"));
