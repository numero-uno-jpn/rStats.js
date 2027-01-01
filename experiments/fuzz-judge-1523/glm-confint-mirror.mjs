// glmConfint on small separated data: every limit against that of the data with 0 and 1 exchanged, in two bundles
// node glm-confint-mirror.mjs <seed> <old bundle> <new bundle> (45 s; absolute paths)
const A=await import(process.argv[3]),B=await import(process.argv[4]);for(const R of [A,B])R.setWarningHandler?.(()=>{});
let sd=+process.argv[2];const u=()=>(sd=(sd*48271)%2147483647)/2147483647;const t0=Date.now(),o={fits:0,lim:0,nanOld:0,nanNew:0,mirOld:0,mirNew:0,infToFinite:0,finiteChanged:0,tOld:0,tNew:0};
const same=(a,b)=>a===b||Number.isNaN(a)&&Number.isNaN(b)||Math.abs(a-b)<=1e-4*Math.abs(a);
while(Date.now()-t0<45000){const hard=o.fits%2,n=14+Math.floor(u()*12),x1=[],x2=[],g=[],y=[];for(let i=0;i<n;i++){const a=+(40+15*(u()+u()+u()-1.5)*2).toFixed(1);x1.push(a);x2.push(hard?Math.round(5*a+60*(u()-.5)):Math.round(100*u()));g.push("abcd"[Math.floor(u()*4)]);y.push(+(u()<1/(1+Math.exp(-(a-40)/(hard?4:10)))))}
if(new Set(g).size<4||new Set(y).size<2)continue;const d={x1,x2,g,y},e={...d,y:y.map(v=>1-v)};const go=(R,d)=>{const q=R.glmConfint(R.glm("y ~ x1 + x2 + g",d,{family:"binomial"}));return [q.lower,q.upper]};
let t=performance.now();const a=go(A,d),am=go(A,e);o.tOld+=performance.now()-t;t=performance.now();const b=go(B,d),bm=go(B,e);o.tNew+=performance.now()-t;o.fits++;
for(const s of [0,1])for(let i=0;i<6;i++){o.lim++;const v=a[s][i],w=b[s][i];o.nanOld+=Number.isNaN(v);o.nanNew+=Number.isNaN(w);o.mirOld+=!same(v,-am[1-s][i]);if(!same(w,-bm[1-s][i])){o.mirNew++;console.log("MIRROR",["lower","upper"][s],i,w,-bm[1-s][i],JSON.stringify(d))}if(Number.isFinite(v)&&!Object.is(v,w))o.finiteChanged++;if(Math.abs(v)===Infinity&&v!==w)o.infToFinite++}}
for(const k of ["tOld","tNew"])o[k]=Math.round(o[k]);console.log(JSON.stringify(o));
