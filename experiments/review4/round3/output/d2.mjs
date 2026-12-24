import {L,N,O,M,js,t,u,z,short,seed} from "./common.mjs";
seed(+(process.argv[2]??3));const T0=Date.now();const tab={},sh={};
while(Date.now()-T0<45000){
 const n=6+Math.floor(u()*10),dec=u()<.5?10:1;const x=Array.from({length:n},()=>Math.round((3+3*u())*dec*(dec===1?3:1))/dec),y=x.map(v=>Math.round((v+.3+(u()<.5?0:.2*z()))*dec)/dec);
 const methodReg=["LinReg","WLinReg","Deming","WDeming","PaBa","PaBaLarge","TS"][Math.floor(u()*7)],methodCi=u()<.4?"nestedbootstrap":"bootstrap";const sd=Math.floor(u()*1e6);
 const f=(m)=>t(()=>{m.setSeed(sd);const r=m.mcreg(x,y,{methodReg,methodCi,methodBootstrapCi:"tBoot",nsamples:199,nnested:15});return [r.intercept.confInt,r.slope.confInt]});
 const [a,b,c]=[f(N),f(M),f(O)];const k=v=>typeof v==="string"?(/missing values/.test(v)?"NAERR":"err"):v.flat().every(Number.isFinite)?(v.flat().every(q=>Math.abs(q)<1e6)?"fin":"huge"):"inf";
 const key=[methodReg,methodCi,"dec"+dec,"new:"+k(a),"mid:"+k(b),"old:"+k(c)].join(" ");tab[key]=(tab[key]??0)+1;if(k(a)!==k(c)&&!sh[key]){sh[key]=1;console.log(key,js({x,y,sd}),short(a,100),short(b,100),short(c,100))}
}
for(const k of Object.keys(tab).sort())console.log(tab[k],k);
