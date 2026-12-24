import * as N from '../lib/new.mjs';import * as M from '../lib/mid.mjs';import * as O from '../lib/old.mjs';import {rng} from './h.mjs';
const T=g=>{try{return g()}catch(e){return 'ERR '+e.message.slice(0,90)}};const B=f=>{if(typeof f!=='string'&&f.beta.rows)f.beta=f.beta.rows.map(q=>q[0]);return f};const nm=f=>typeof f==='string'?f:' b '+f.beta.map(q=>q.toPrecision(5));
let c=0,bad=0,diffOld=0;const T0=Date.now();
// exact rank by rational arithmetic on scaled integers
const rank=A=>{const M=A.map(r=>r.map(v=>BigInt(Math.round(v*1e6))));let r=0;const n=M.length,p=M[0].length,keep=[];const cols=[];
 for(let j=0;j<p;j++){let v=M.map(q=>[q[j],1n]);/* fraction-free elimination */cols.push(j)}
 let B=M.map(q=>q.slice());let prev=1n;for(let j=0;j<p&&r<n;j++){let pi=-1;for(let i=r;i<n;i++)if(B[i][j]!==0n){pi=i;break}if(pi<0)continue;[B[r],B[pi]]=[B[pi],B[r]];for(let i=r+1;i<n;i++){for(let l=j+1;l<p;l++)B[i][l]=(B[i][l]*B[r][j]-B[i][j]*B[r][l])/prev;B[i][j]=0n}prev=B[r][j];keep.push(j);r++}return keep};
for(let s=0;s<4000&&Date.now()-T0<50000;s++){const R=rng(s+4001),k=R.i(8,25),base=R.pick([0,2000,0,45000]),span=R.pick([4,10,20]),x=Array.from({length:k},()=>base+R.i(0,span));const cen=base+R.i(0,span);const g=x.map(()=>R.i(0,2));
 const kinds=[q=>x[q],q=>x[q]**2,q=>x[q]-cen,q=>(x[q]-cen)**2,q=>+(g[q]===1),q=>+(g[q]===2),q=>+(g[q]===0),q=>2*x[q]+3,q=>(x[q]-cen)*(g[q]===1),q=>1,q=>x[q]*(g[q]===1),q=>g[q],q=>x[q]/7,q=>(x[q]-cen)**3];
 const cs=Array.from({length:R.i(1,5)},()=>R.pick(kinds));const X=x.map((_,i)=>cs.map(f=>+f(i)));
 const y=x.map((q,i)=>.1*(q-base)+R.n()*.3),v=x.map(()=>.02+.05*R.u());const o=x.map((_,i)=>'s'+i);
 const r=[N,M,O].map(L=>[B(T(()=>L.rma(y,v,{mods:X}))),T(()=>L.rmaMv(y,v,{mods:X,random:'~ 1 | o',data:{o}}))]);c++;
 const full=x.map((_,i)=>[1,...X[i]]);const ex=x.some(z=>z>1e9)?null:(kinds[12]&&cs.includes(kinds[12]))?null:rank(full);
 const p=r[0].map(f=>typeof f==='string'?f:f.beta.length);const same=typeof p[0]==='number'&&typeof p[1]==='number'?p[0]===p[1]&&r[0][0].beta.every((b,i)=>Math.abs(b-r[0][1].beta[i])<1e-3*(r[0][0].se[i])):p[0]===p[1];
 const okRank=ex===null||typeof p[0]==='string'||p[0]===ex.length;const oldSame=typeof r[2][0]==='string'||typeof r[0][0]==='string'?(typeof r[2][0]===typeof r[0][0]):r[2][0].beta.length===r[0][0].beta.length;if(!oldSame)diffOld++;
 const pl=f=>typeof f==='string'?f:f.beta.length;if(ex&&(p[0]!==p[1]||p[0]!==ex.length)&&bad++<8)console.log(s,'k',k,'base',base,'span',span,'cen',cen,'cols',cs.map(f=>f.toString().slice(3)).join(' ; '),'\n   exact rank',ex?.length,'rma',nm(r[0][0]),'\n   mv',nm(r[0][1]),'\n   mid',nm(r[1][0]),'\n   old',nm(r[2][0]))}
console.log({c,bad,diffOld})
