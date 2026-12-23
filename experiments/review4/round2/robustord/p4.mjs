import {L,gen,tr} from './ord-lib.mjs';import {rng} from './rng.mjs';
const T0=Date.now(),cnt={},ex={};const bump=k=>cnt[k]=(cnt[k]??0)+1;const N=L.new;
for(let seed=1;Date.now()-T0<54000;seed++){const R=rng(seed);const n=R.pick([60,100]);R.x2=0;const d=gen(R,n,4,'scale');const yr=d.u.map(v=>Math.round(v*3));
 for(const link of ['logit','cloglog'])for(const [f,sc,rx] of [['y ~ x + I(x^2)','~x',/\^2|^x$/],['y ~ g','~x*g',/x/],['y ~ g','~x + I(x^2)',/\^2/],['y ~ x*g','~g',/x:g|g:x|^x$/]]){let c0;
  for(const o of [0,60,100,1990]){const D={x:yr.map(v=>v+o),y:d.y,g:d.g};for(const lib of o?['new','old']:['new']){const m=tr(()=>L[lib].clm(f,D,{link,scale:sc}));const k=`${lib} ${link} ${f} s${sc} ${o}`;if(typeof m==='string'){bump(k+' fit '+m.slice(0,40));continue}if(m.convergence.code!==0){bump(k+' code'+m.convergence.code);continue}
   const c=tr(()=>L[lib].clmConfint(m));if(typeof c==='string'){bump(k+' '+c.slice(0,50));continue}
   const nl=Object.keys(m.beta).length;const pick=c.rows.flatMap((r,i)=>{const isS=i>=nl;const ok=f.includes('^2')&&!isS?/\^2/.test(r)&&false:sc.includes('x*g')?isS&&/x/.test(r):sc.includes('^2')?isS&&/\^2/.test(r):sc==='~g'?/x/.test(r):isS;return ok?[i]:[]});
   const v=pick.map(i=>c.values[i]);if(!o){c0=v;continue}if(!c0)continue;
   const nan=v.flat().some(z=>!Number.isFinite(z));const bad=v.some((r,i)=>r.some((z,j)=>Number.isFinite(z)&&Math.abs(z-c0[i][j])>1e-3*(c0[i][1]-c0[i][0])));bump(k+(bad?' BAD':nan?' NaN+warn'+(c.warnings.length>0):' ok'));if(bad&&lib==='new'&&(ex[k]=(ex[k]??0)+1)<2)console.log(k,'seed',seed,JSON.stringify(v),'origin0',JSON.stringify(c0),c.warnings)}}}
}
console.log(Object.entries(cnt).sort().map(e=>e.join(': ')).join('\n'));
