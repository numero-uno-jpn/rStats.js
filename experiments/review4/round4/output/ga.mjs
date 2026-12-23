import {N,M,O,rng} from './c.mjs';
// pgamma/qgamma/gammainc identities
const r=rng(8);const w={};const chk=(k,e,i)=>{if(!w[k]||!(e<=w[k][0]))w[k]=[e,JSON.stringify(i)]};const rel=(a,b)=>a===b?0:Math.abs(a-b)/Math.max(Math.abs(a),Math.abs(b),1e-300);
let ch=0;
for(let i=0;i<20000;i++){const a=10**(r()*8-3),x=a*10**(r()*3-1.5);
 const g=N.gammainc(x,a),p=N.pgamma(x,a),q=N.pgamma(x,a,{lowerTail:false});chk("p+q=1",Math.abs(p+q-1),[x,a]);
 if(a<150&&p>1e-300){chk("gammainc lower",rel(g.lower,p*N.gamma(a)),[x,a,g.lower,p*N.gamma(a)]);if(q>1e-300)chk("gammainc upper",rel(g.upper,q*N.gamma(a)),[x,a])}
 // recurrence P(a+1,x)=P(a,x)-x^a e^-x/Gamma(a+1) via dpois
 const k=N.dgamma(x,a+1);const p1=N.pgamma(x,a+1),q1=N.pgamma(x,a+1,{lowerTail:false});if(k>1e-290){if(p<.5)chk("rec low",Math.abs(p-(p1+k))/p,[x,a]);else chk("rec up",Math.abs(q1-(q+k))/q1,[x,a])}
 const u=r();const z=N.qgamma(u,a);if(z>1e-290)chk("q inv",Math.abs(N.pgamma(z,a)-u)/Math.max(1e-300,Math.min(u,1-u))/Math.max(1,z*N.dgamma(z,a)/Math.min(u,1-u)),[u,a,z]);
 for(const [f,args] of [["pgamma",[x,a]],["qgamma",[u,a]],["ppois",[Math.floor(x),a]],["dpois",[Math.floor(x),a]],["qpois",[u,a]]])if(!Object.is(N[f](...args),O[f](...args)))ch++;
}
console.log("changed vs old",ch,w);
