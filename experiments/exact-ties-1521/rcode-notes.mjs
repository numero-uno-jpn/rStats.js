import { writeFileSync } from "node:fs";
const L=await import(process.env.T+"/next.mjs");let z=+process.argv[2]||7;const u=()=>(z=(z*16807)%2147483647)/2147483647,ri=(a,b)=>a+Math.floor(u()*(b-a+1));
const lf=(n)=>L.lgamma(n+1),eps=()=>[0.5e-7,0.9e-7,0.1e-7,1.1e-7,2e-7,-0.5e-7,1e-9][ri(0,6)];const pair=(n)=>{const m=ri(1,n-1);let x=ri(0,n),y=2*m-x+ri(-2,2);return y<0||y>n||y===x?pair(n):[x,y]};
const gen={
 pois1:()=>{const [x,y]=pair(ri(10,300));return ["poissonTest",[x,{r:Math.exp((lf(y)-lf(x)+eps())/(y-x))}]]},
 binom:()=>{const n=ri(20,2000),[x,y]=pair(n),o=Math.exp((lf(y)+lf(n-y)-lf(x)-lf(n-x)+eps())/(y-x));return ["binomTest",[x,n,{p:o/(1+o)}]]},
 pois2:()=>{const n=ri(20,1000),[x,y]=pair(n),o=Math.exp((lf(y)+lf(n-y)-lf(x)-lf(n-x)+eps())/(y-x));return ["poissonTest",[[x,n-x],{r:o,T:[1,1]}]]},
 fisherOr:()=>{const m=ri(20,300),n=ri(20,300),k=ri(5,Math.min(m,n)),[x,y]=pair(k),h=(i)=>-lf(i)-lf(m-i)-lf(k-i)-lf(n-k+i),o=Math.exp((h(x)-h(y)+eps())/(y-x));return ["fisherTest",[[[x,k-x],[m-x,n-k+x]],{or:o}]]},
 fisher2:()=>{const a=ri(2000,60000),b=ri(2000,60000),q=.3+u();const c=Math.round(a*q),d=Math.round(b*q*(1+(u()-.5)*.02));return ["fisherTest",[[[a,b],[c,d]]]]},
 fisherRC:()=>{const s=ri(25,70);return ["fisherTest",[Array.from({length:2},()=>Array.from({length:3},()=>ri(s>>1,s)))]]},
 mantel:()=>{const s=ri(1000,5000);return ["mantelhaenTest",[Array.from({length:2},()=>[[ri(s>>1,s),ri(s>>1,s)],[ri(s>>1,s),ri(s>>1,s)]]),{exact:true}]]},
};if(process.argv[3])for(const k of Object.keys(gen))if(!process.argv[3].split(",").includes(k))delete gen[k];
const out=[];for(const [k,g] of Object.entries(gen)){let yes=0,no=0,n=0;const end=Date.now()+(+process.argv[4]||6000);while(Date.now()<end&&(yes<40||no<40)){const [f,a]=g();n++;let c;try{c=L.rCode(f,a)}catch(e){console.log(k,String(e),JSON.stringify(a));break}if(!c.call)continue;const t=c.notes.filter(q=>q.difference==="D1764");const st=t.length===0?0:/With these/.test(t[0].message)?1:2;if(st===1?yes>=40:no>=40)continue;let p;try{p=L[f](...a).pValue}catch{continue}if(st===1)yes++;else no++;out.push({k,st,p,call:c.call,a:JSON.stringify(a)})}console.log(k,"tried",n,"note",yes,"none",no)}
for(const [f,a] of [["fisherTest",[[[82,83],[177,260]]]],["binomTest",[1174,3446,{p:0.325}]],["poissonTest",[96,{r:117.3427}]],["mantelhaenTest",[[[[15,41],[20,26]],[[10,26],[9,13]]],{exact:true}]]]){const c=L.rCode(f,a);out.push({k:"D1764",st:c.notes.some(q=>q.difference==="D1764"&&/With these/.test(q.message))?1:0,p:L[f](...a).pValue,call:c.call,a:JSON.stringify(a)})}
writeFileSync(process.env.T+"/tn"+(process.argv[5]??"")+".json",JSON.stringify(out));writeFileSync(process.env.T+"/tn"+(process.argv[5]??"")+".R",out.map((o,i)=>`cat(${i}, format((${o.call})$p.value, digits = 17), "\\n")`).join("\n")+"\n");
