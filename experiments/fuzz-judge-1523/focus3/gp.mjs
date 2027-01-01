import { writeFileSync } from "node:fs";
let s=99;const u=()=>{s=(s*1103515245+12345)%2147483648;return s/2147483648},r=x=>Number(x.toPrecision(6)),num=a=>`c(${a.join(",")})`;const C=[];let R='n <- function(x) paste(format(as.numeric(x), digits = 12), collapse = " ")\n';
for(let i=0;i<24;i++){const n=60+Math.floor(u()*60),k=[1,1000,.001][i%3],x1=Array.from({length:n},()=>r(u()*4-2)),x2=x1.map(()=>r(u()*4-2)),w=i%4===3?x1.map(()=>r(.5+u())):null,y=x1.map((a,j)=>r(k*(50+(i%2?Math.exp(.6*a+.4*x2[j]):(a+.5*x2[j])**2)+.1*u())));C.push({x1,x2,y,w});
R+=`d <- data.frame(x1 = ${num(x1)}, x2 = ${num(x2)}, y = ${num(y)}); m <- ppr(y ~ x1 + x2, data = d, nterms = 1${w?`, weights = ${num(w)}`:""}); cat("P ${i} ", n(m$beta), " | ", n(m$ys), " | ", n(m$alpha), " | ", n(head(fitted(m), 4)), "\\n", sep = "")\n`}
writeFileSync("pc.json",JSON.stringify(C));writeFileSync("p.R",R);
