import {N,M,O,rng,q} from "./h.mjs";import {cor,eig} from "./gen.mjs";
const u=rng(5);const t0=Date.now();const cnt={};const add=k=>cnt[k]=(cnt[k]??0)+1;let shown=0;
const data={};function mk(J){const y=[],V=[],lv=[],st=[];for(let i=0;i<8;i++)for(let l=0;l<J;l++){if((i*7+l*3)%5===0)continue;y.push(+(u.n()).toFixed(2));V.push(.05+.01*l);lv.push("L"+l);st.push("s"+i);}return{y,V,lv,st};}
const DS={3:mk(3),4:mk(4),5:mk(5)};
while(Date.now()-t0<50000){const J=3+Math.floor(u()*3),d=DS[J],rank=1+Math.floor(u()*J);
 const B=Array.from({length:J},()=>Array.from({length:rank},()=>u.n()));const nn=B.map(b=>Math.hypot(...b));
 let rho=[];for(let i=0;i<J;i++)for(let j=i+1;j<J;j++)rho.push(Math.max(-1,Math.min(1,B[i].reduce((a,b,c)=>a+b*B[j][c],0)/nn[i]/nn[j])));
 const dig=[99,2,3,4,6][Math.floor(u()*5)];const lam=eig(cor(J,rho))[0];
 const g=rho.map(r=>dig===99?r:+r.toFixed(dig));const lr=eig(cor(J,g))[0];
 const allf=u()<.4;const sub=allf?g:g.map(v=>u()<.5?v:null);if(sub.every(v=>v===null))continue;
 const struct=u()<.7?"UN":"UN";const o={random:"~ lv | st",struct,data:{lv:d.lv,st:d.st},rho:sub,tau2:Array(J).fill(.5),method:"ML"};
 if(!allf&&sub.filter(v=>v===null).length>3)continue;
 const f=q(()=>N.rmaMv(d.y,d.V,o));const key=(allf?"all":"some")+" J"+J+" dig"+dig;
 if(f.err){add(key+" ERR");if(shown++<25)console.log(key,"rank",rank,f.err,JSON.stringify(sub),"lam rounded",lr);continue;}
 const ch=Math.max(...sub.map((v,i)=>v===null?0:Math.abs(f.rho[i]-v)));const poss=lr>=-1e-13; // completion exists for sure
 const w=f.warnings.filter(x=>/multiplied/.test(x)).join();
 if(poss&&ch>1e-9){add(key+" changed though possible");if(shown++<25)console.log(key,"rank",rank,"CHANGED",ch,JSON.stringify(sub),lr,w);}
 else if(allf&&!poss){const c=1/(1-lr);const cc=f.rho.findIndex((_,i)=>Math.abs(g[i])>.1);const by=f.rho[cc]/g[cc];if(Math.abs(by-c)>1e-6*0+ (1-c)*.02+1e-9){add(key+" factor off");if(shown++<25)console.log(key,"factor",by,"right",c);}else add(key+" ok shrunk");}
 else add(key+" ok"+(ch>1e-9?" shrunk":""));
 const e=eig(cor(J,f.rho))[0];if(e<-1e-6){add("result not psd");if(shown++<25)console.log("notpsd",e,key,JSON.stringify(sub),JSON.stringify(f.rho));}}
console.log(cnt);
