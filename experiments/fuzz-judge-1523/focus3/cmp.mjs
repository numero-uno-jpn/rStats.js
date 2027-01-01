import { readFileSync, existsSync } from "node:fs";
const R=await import("../b17/fixed.mjs"),O=await import("../old1522.mjs");for(const r of[R,O])r.setWarningHandler?.(()=>{});
const {A,B}=JSON.parse(readFileSync("cases.json")),C=JSON.parse(readFileSync("pc.json"));
const rd=f=>existsSync(f)?readFileSync(f,"utf8").split("\n").filter(Boolean).map(l=>{const m=l.match(/^(\w) (\d+) (.*)$/);return{i:+m[2],t:m[3]}}):[];
const nums=t=>t.trim().split(/\s+/).filter(Boolean).map(x=>x==="NA"?NaN:Number(x)),rel=(a,b)=>a.length!==b.length?Infinity:Math.max(0,...a.map((x,i)=>Number.isNaN(x)&&Number.isNaN(b[i])?0:Number.isNaN(x-b[i])?Infinity:Math.abs(x-b[i])/Math.max(Math.abs(b[i]),1e-3)));
const which=process.argv[2];
if(which.includes("p")){const q=[];for(const{i,t}of rd("p.txt")){const c=C[i],[b,ys,al]=t.split("|").map(nums),m=R.ppr(c.x1.map((v,j)=>[v,c.x2[j]]),c.y,{nterms:1,...(c.w?{weights:c.w}:{})});q.push([i,m.beta[0]/b[0],m.ys/ys[0]])}
 const k=q.map(v=>v[1]).sort((a,b)=>a-b);console.log("ppr",q.length,"beta/R from",k[0],"median",k[k.length>>1],"to",k.at(-1),"ys/R",Math.max(...q.map(v=>Math.abs(v[2]-1))))}
if(which.includes("a")){let ok=0,oldBad=0;for(const{i,t}of rd("a.txt")){const c=A[i];if(t.startsWith("ERROR")){console.log("A",i,c.f,t.slice(0,120));continue}
 const[nm,e,s,d]=t.split("|");const names=nm.trim().split(",");const go=L=>{const m=L.lmer(c.f,c.d,c.wt?{weights:c.wt}:{}),x=L.lsMeans(m);return x};let x;try{x=go(R)}catch(z){console.log("A",i,c.f,"js error",z.message);continue}
 if(i===0)console.log(JSON.stringify(x).slice(0,300));const key=x.terms.map((t,j)=>{const l=x.rows?.[j]??x.levels?.[j]??x.labels?.[j]??"";return String(t)+String(l)});
 const srt=(a)=>[...a].map(v=>v).sort((p,q)=>p-q);const E=rel(srt(x.estimate),srt(nums(e))),S=rel(srt(x.stdError),srt(nums(s))),D=rel(srt(x.df),srt(nums(d)));let o;try{o=rel(srt(go(O).estimate),srt(nums(e)))}catch{o=NaN}
 if(o>1e-3)oldBad++;if(E<1e-4&&S<1e-4&&D<1e-3)ok++;else console.log("A",i,c.f,"est",E,"se",S,"df",D,"n",x.estimate.length,nums(e).length)}console.log("lsMeans agree",ok,"of",rd("a.txt").length,"; 1.52.2 wrong in",oldBad)}
if(which.includes("b")){let ok=0,low=0;const n=rd("b.txt");for(const{i,t}of n){const c=B[i];if(t.startsWith("ERROR")){console.log("B",i,c.st.join(),t.slice(0,120));continue}
 const[p,lo,hi,tl,gl,ll,t2,g2]=t.split("|");let m,x;try{m=R.rmaMv(c.y,c.v,{random:c.two?["~ a | f","~ b | h"]:"~ a | f",struct:c.two?c.st:c.st[0],data:c.d,method:c.ml?"ML":"REML"});x=R.predictRmaMv(m,{level:c.level})}catch(z){try{x=R.predictRmaMv(m,{confLevel:c.level/100})}catch(y){console.log("B",i,c.st.join(),"js error",z.message,"/",y.message);continue}}
 const E=rel(x.pred,nums(p)),L=rel(x["pi.lb"],nums(lo)),H=rel(x["pi.ub"],nums(hi)),lv=(a)=>(a??[]).filter(v=>v!=null).join(","),T=lv(x["tau2.level"])===tl.trim().replace(/^,/,"")&&lv(x["gamma2.level"])===gl.trim().replace(/^,/,"");
 if(E<2e-3&&L<5e-3&&H<5e-3&&T)ok++;else console.log("B",i,c.st.join(),"pred",E.toExponential(1),"lo",L.toExponential(1),"hi",H.toExponential(1),"levels",T,"ll",m.logLik??m.ll??"",ll,"tau2",m.tau2?.map(v=>v.toPrecision(4)).join(),t2,"g2",m.gamma2?.map(v=>v.toPrecision(4)).join(),g2)}console.log("predictRmaMv agree",ok,"of",n.length)}
process.exit(0);
