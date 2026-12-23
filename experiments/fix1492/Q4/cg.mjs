// confintGlmer at several origins: args lib seed family shifts...
import{rng}from'/Users/umetaninaoyuki/repos/EMUYN/rStats.js/.claude/worktrees/fix1492/experiments/fix1492/P6/h.mjs';
const[,,lib,s,fam,...sh]=process.argv;const L=await(await import('./lib.mjs')).default(lib);
const R=rng(+s*17),d={y:[],x:[],g:[]};const G=8;for(let k=0;k<G;k++){const a=R.n()*.8,b=R.n()*.4;for(let j=0;j<10;j++){const x=R.i(0,4);d.x.push(x);d.g.push('g'+k);const e=-.6+a+.3*x+b*x;if(fam==='poisson'){let n=0,p=Math.exp(-Math.exp(e*.6)),c=p,q=R.u();while(q>c&&n<200){n++;p*=Math.exp(e*.6)/n;c+=p}d.y.push(n)}else d.y.push(R.u()<1/(1+Math.exp(-e))?1:0)}}
for(const q of sh){const t=performance.now();const f=L.glmer('y ~ x + (x | g)',{...d,x:d.x.map(v=>v+ +q)},{family:fam});const t1=performance.now();const r=L.confintGlmer(f);console.log(lib,s,fam,q,JSON.stringify(r.lower.map((v,i)=>[+v.toPrecision(8),+r.upper[i].toPrecision(8)])),r.warnings.join(),(performance.now()-t1).toFixed()+'ms')}
