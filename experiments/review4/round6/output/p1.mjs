const L={};for(const k of ["old","mid","new"]){L[k]=await import("../lib/"+k+".mjs");L[k].setWarningHandler?.(()=>{})}
let s=71;const u=()=>(s=(s*48271)%2147483647)/2147483647;const {pnorm:P,qnorm:Q}=L.new;
const pw=(n,a,b,sig,alt,strict)=>{const sd=alt==="one.sided"?1:2,z=Q(1-sig/sd),pb=(a+b)/2,v=a*(1-a)+b*(1-b),d=Math.sqrt(n)*Math.abs(a-b),w=z*Math.sqrt(2*pb*(1-pb));if(strict&&sd===2)return P((d-w)/Math.sqrt(v))+1-P((d+w)/Math.sqrt(v));return P((d-w)/Math.sqrt(v))};
const st={};
for(let t=0;t<6000;t++){const known=u()<.2?0:u()<.25?1:u()<.3?[.5,1e-4,.999,1e-10][Math.floor(4*u())]:u(),n=u()<.3?2+Math.floor(8*u()):Math.round(10**(1+3*u())),power=u()<.1?[.05,.025,.01,.999][Math.floor(4*u())]:.05+.94*u(),sig=[.05,.01,.1,.2][Math.floor(4*u())],alt=u()<.5?"one.sided":"two.sided",strict=u()<.3,which=u()<.5?"p1":"p2",tol=u()<.15?1e-8:undefined;
 const o={n,power,sigLevel:sig,alternative:alt,strict,[which==="p1"?"p2":"p1"]:known,...(tol?{tol}:{})};
 const r={};for(const k in L){try{r[k]=L[k].powerPropTest(o)}catch(e){r[k]=e.message}}
 // brute force: roots on either side
 const g=x=>pw(n,x,known,sig,alt,strict)-power;const roots=(a,b)=>{const out=[];if(a===b)return out;let pv=NaN,px;for(let i=1;i<=6000;i++){const q=i/6000;const x=a+(b-a)*(q<.3?q**3*(.3/.027):q);const v=g(x);if(pv*v<0){let l=px,h=x;for(let j=0;j<60;j++){const m=(l+h)/2;if(g(m)*pv>0)l=m;else h=m}out.push((l+h)/2)}if(v===0)out.push(x);pv=v;px=x}return out};
 const pr=roots(known,which==="p1"?0:1),ot=roots(known,which==="p1"?1:0);const N=r.new;let key;
 if(typeof N==="string")key=pr.length+ot.length?"ERR-though-root":"err-ok";else{const x=N[which],res=Math.abs(g(x)),side=which==="p1"?x<=known:x>=known;const wn=N.warnings.length>0;
  key=!(x>=0&&x<=1)?"OUT":res>(tol?1e-4:6e-3*Math.min(power,1-power)+1e-9)?"NOROOT":side?(wn?"WARN-proper":"ok"):(pr.length?"OTHER-though-proper":wn?"ok-other":"other-NOWARN");}
 if(key==="ok"&&typeof r.old!=="string"&&r.old[which]!==N[which])key=Math.abs(r.old[which]-N[which])<1e-3?"ok-oldnear":"ok-olddiff"+(r.old[which]<0||r.old[which]>1?"-oldout":"");
 st[key]=(st[key]||0)+1;if(/^[A-Z]|NOWARN|olddiff$/.test(key)&&st[key]<5)console.log(key,JSON.stringify(o),"new",typeof N==="string"?N:[N[which],g(N[which]),N.warnings],"old",typeof r.old==="string"?r.old:r.old[which],"mid",typeof r.mid==="string"?r.mid:r.mid[which],"roots",pr,ot)}
console.log(st);
for(const o of [{n:20,p1:null,p2:0,power:.8},{n:20,p1:1,power:.8},{n:20,p1:0,power:.8},{n:20,p2:1,power:.8},{n:20,p2:0,power:.8,strict:true},{n:20,p1:1,power:.8,alternative:"one.sided",tol:.01},{n:3,p2:0,power:.99},{p1:0,p2:1,power:.8},{p1:0,p2:0,power:.8},{n:20,p1:0,p2:1},{n:20,p1:0,p2:0},{n:20,p1:0,p2:.3,power:.8,sigLevel:null}])console.log(JSON.stringify(o),["old","mid","new"].map(k=>{try{const q=L[k].powerPropTest(o);return k+" "+[q.n,q.p1,q.p2,q.power,q.sigLevel,q.warnings]}catch(e){return k+" "+e.message.slice(0,80)}}).join(" | "));
