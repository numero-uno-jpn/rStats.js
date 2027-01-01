import { writeFileSync } from "node:fs";
let s=20270102;const u=()=>{s=(s*1103515245+12345)%2147483648;return s/2147483648},n=()=>Math.sqrt(-2*Math.log(u()+1e-12))*Math.cos(6.283185307*u()),r=(x,k=3)=>Number(x.toFixed(k)),pick=a=>a[Math.floor(u()*a.length)];
const num=a=>`c(${a.map(x=>x===null?"NA":String(x)).join(",")})`,str=a=>`c(${a.map(x=>`"${x}"`).join(",")})`;
const A=[],B=[];
const F=["z + g","z * g","z * g + h","x * z + g","z + w2 + g","z * w2 + g","z * g + x","I(z^2) + z + g","z:g + g","g * h + z","z + x + g * h","z * x * g"];
for(let i=0;i<72;i++){const N=40+Math.floor(u()*50),lv=pick([[0,1],[0,1],[1,2],[-1,1],[0,10],[2.5,7]]),p=pick([.15,.3,.7]),k=6+Math.floor(u()*5);
 const d={id:[],g:[],h:[],z:[],w2:[],x:[],y:[]};const e=Array.from({length:k},()=>n()*.8);
 for(let j=0;j<N;j++){const a=j%k,g=pick(["a","b","c"]),h=pick(["p","q"]),z=lv[u()<p?1:0],w=u()<.4?1:0,x=r(5+2*n());d.id.push("s"+a);d.g.push(g);d.h.push(h);d.z.push(i%4===3&&u()<.06?null:z);d.w2.push(w);d.x.push(x);d.y.push(i%5===4&&u()<.05?null:r(2+.5*(z-lv[0])/(lv[1]-lv[0])*(g==="b"?3:1)+.3*x+.4*w+e[a]+n()))}
 const wt=i%6===5?d.y.map(()=>pick([1,2,.5])):null,re=i%7===6?"(1 + x | id)":"(1 | id)";A.push({f:`y ~ ${F[i%F.length]} + ${re}`,d,wt})}
const S=["HCS","UN","HAR","CS","ID","DIAG"];
for(let i=0;i<60;i++){const m=14+Math.floor(u()*12),q=2+i%2,lev=["u","p","k"].slice(0,q);const y=[],v=[],f=[],a=[],h=[],b=[];
 for(let j=0;j<m;j++)for(let l=0;l<q;l++){if(u()<.1)continue;f.push("s"+(j+1));a.push(lev[l]);h.push("t"+(j%7+1));b.push("xy"[Math.floor(u()*2)]);v.push(r(.02+u()*.08));y.push(i%5===4&&u()<.05?null:r(.5+n()*(.3+.4*l)+l*.1))}
 const two=i%3===2;B.push({y,v,d:{f,a,h,b},st:two?[pick(S.filter(x=>x!=="HAR")),pick(["HCS","CS","DIAG"])]:[S[(i+Math.floor(i/3))%6]],two,level:i%4===3?90:95,ml:i%7===6})}
writeFileSync("cases.json",JSON.stringify({A,B}));
let R="suppressMessages(suppressWarnings({library(lmerTest);library(metafor)}))\nn <- function(x) paste(format(as.numeric(x), digits = 12), collapse = \" \")\n";
A.forEach((c,i)=>{const d=Object.entries(c.d).map(([k,v])=>`${k} = ${"id g h".split(" ").includes(k)?`factor(${str(v)})`:num(v)}`).join(", ");
 R+=`cat("A ${i} ", tryCatch(suppressWarnings(suppressMessages({ d <- data.frame(${d}); m <- lmer(${c.f}, data = d${c.wt?`, weights = ${num(c.wt)}`:""}, control = lmerControl(optimizer = "bobyqa", optCtrl = list(rhoend = 1e-10))); t <- as.data.frame(ls_means(m)); k <- order(rownames(t)); paste(paste(gsub(" ", "", rownames(t)[k]), collapse = ","), "|", n(t$Estimate[k]), "|", n(t[["Std. Error"]][k]), "|", n(t$df[k])) })), error = function(e) paste("ERROR", conditionMessage(e))), "\\n", sep = "")\n`});
B.forEach((c,i)=>{const d=Object.entries(c.d).map(([k,v])=>`${k} = ${str(v)}`).join(", ");
 R+=`cat("B ${i} ", tryCatch(suppressWarnings(suppressMessages({ d <- data.frame(y = ${num(c.y)}, v = ${num(c.v)}, ${d}); m <- rma.mv(y, v, random = ${c.two?"list(~ a | f, ~ b | h)":"~ a | f"}, struct = ${str(c.st)}, data = d, method = "${c.ml?"ML":"REML"}", control = list(rel.tol = 1e-12)); p <- predict(m, level = ${c.level}); paste(n(p$pred), "|", n(p$pi.lb), "|", n(p$pi.ub), "|", paste(c("", as.character(p$tau2.level)), collapse = ","), "|", paste(c("", as.character(p$gamma2.level)), collapse = ","), "|", n(logLik(m)), "|", n(m$tau2), "|", n(m$gamma2)) })), error = function(e) paste("ERROR", conditionMessage(e))), "\\n", sep = "")\n`});
writeFileSync("focus.R",R);
