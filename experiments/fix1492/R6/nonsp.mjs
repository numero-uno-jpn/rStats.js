import * as N from './now.mjs';import * as W from '../r26/lib/new.mjs';import {rng,rn} from './own.mjs';for(const L of [N,W])L.setWarningHandler?.(()=>{});
const T0=Date.now(),c={};const T=[0,0];
for(let s=1;Date.now()-T0<55000;s++){const u=rng(s*41+3),st=['CS','HCS','UN','ID','DIAG','AR','HAR','CAR','GEN','none'][s%10],k=8+Math.floor(u()*30),g=[],t=[],id=[];for(let i=0,o=0;i<k;o++){const m=1+Math.floor(u()*4);for(let j=0;j<m&&i<k;j++,i++){g.push('s'+o);t.push(j+1);id.push('i'+i%7)}}
 const v=t.map(()=>.01+.15*u()**2),oe={},y=t.map((x,i)=>rn(u)*Math.sqrt(v[i])+(oe[g[i]]??=rn(u)*.5)*(1+x*.2));const o={data:{g,t:['GEN','CAR'].includes(st)?t:t.map(q=>'a'+q),id},random:st==='none'?'~ 1 | g':u()<.3?['~ t | g','~ 1 | id']:'~ t | g',method:u()<.6?'REML':'ML',...(st==='none'?{}:{struct:st})};
 let r;try{r=[N,W].map((L,i)=>{const q=performance.now();const f=L.rmaMv(y,v,o);T[i]+=performance.now()-q;return f});}catch(e){continue}
 const z=c[st]??={n:0,same:0,higher:0,lower:0};z.n++;const ll=f=>f['fit.stats'][f.method].ll,strip=f=>JSON.stringify({...f});if(strip(r[0])===strip(r[1]))z.same++;else if(ll(r[0])>ll(r[1])+1e-9)z.higher++;else if(ll(r[0])<ll(r[1])-1e-9)z.lower++;else z.other=(z.other??0)+1;}
console.log(c,T);
