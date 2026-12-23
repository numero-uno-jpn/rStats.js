const L={};for(const k of ["old","mid","new"]){L[k]=await import("../lib/"+k+".mjs");L[k].setWarningHandler?.(()=>{})}
const N=L.new;const Phi=N.pnorm,qn=N.qnorm;
// own power (as documented by power.prop.test)
const pw=(n,p1,p2,a,alt,strict)=>{const ts=alt==="two.sided"?2:1,qu=qn(a/ts,{lowerTail:false}),d=Math.abs(p1-p2),v1=p1*(1-p1),v2=p2*(1-p2),q=qu*Math.sqrt((p1+p2)*(1-(p1+p2)/2)),s=Math.sqrt(v1+v2);
 return strict&&ts===2?Phi((Math.sqrt(n)*d-q)/s)+Phi((-Math.sqrt(n)*d-q)/s):Phi((Math.sqrt(n)*d-q)/s)};
let s=+process.argv[2]||31;const u=()=>(s=(s*48271)%2147483647)/2147483647;const pick=a=>a[Math.floor(u()*a.length)];
const c={ok:0,noRootOk:0,badPower:0,out:0,side:0,falseErr:0,noWarn:0,falseWarn:0,diffOld:0,diffMid:0};const ex={};const T0=Date.now();
const add=(k,o)=>{c[k]=(c[k]??0)+1;(ex[k]??=[]).length<4&&ex[k].push(o)};
while(Date.now()-T0<45000){const n=pick([2,3,4,5,6,7,8,10,12,15,200,1000,10000,1e6]),known=pick([.5,.001,.999,.01,.95,.9,.3,.05,u(),u()]),power=pick([.8,.9,.95,.5,.99,.3,.1,.06,.999,u()]),a=pick([.05,.05,.01,.1,.001]),alternative=pick(["two.sided","one.sided"]),strict=pick([false,true]),which=pick(["p1","p2"]);
 const kn=which==="p1"?"p2":"p1";const opt={n,[kn]:known,power,sigLevel:a,alternative,strict};
 const f=x=>which==="p1"?pw(n,x,known,a,alternative,strict)-power:pw(n,known,x,a,alternative,strict)-power;
 // brute roots on each side
 const roots=(lo,hi)=>{const g=[];const K=400;for(let i=0;i<=K;i++){const t=i/K;const w=t<.5?.5*Math.pow(2*t,4):1-.5*Math.pow(2*(1-t),4);g.push(lo+(hi-lo)*w)}const r=[];let p=f(g[1]);for(let i=2;i<K;i++){const q=f(g[i]);if(p*q<0)r.push((g[i]+g[i-1])/2);p=q}return r};
 const below=known>0?roots(0,known):[],above=known<1?roots(known,1):[];const proper=which==="p1"?below:above,other=which==="p1"?above:below;
 const g=(M)=>{const w=[];M.setWarningHandler?.(x=>w.push(x.message??x));try{const r=M.powerPropTest(opt);return{v:r[which],w:r.warnings??w,r}}catch(e){return{e:e.message}}};
 const r=g(N),o=g(L.old);
 if(r.e){if(/must|between/.test(r.e)&&!/achieve/.test(r.e)){add("otherErr:"+r.e.slice(0,80),JSON.stringify(opt));continue}if(proper.length+other.length>0)add("falseErr",JSON.stringify([opt,r.e,proper,other]));else c.noRootOk++;continue}
 if(!(r.v>=0&&r.v<=1)){add("out",JSON.stringify([opt,r.v]));continue}
 const rt=[...proper,...other];if(Math.abs(f(r.v))>1e-5&&!(rt.some(q=>Math.abs(q-r.v)<4e-4))&&Math.abs(f(r.v))>1e-4){add("badPower",JSON.stringify([opt,r.v,f(r.v)+power,"roots",proper,other,"old",o.v]));}
 const isProper=which==="p1"?r.v<=known:r.v>=known;const warned=r.w.length>0;
 if(!isProper&&proper.length)add("side",JSON.stringify([opt,r.v,proper]));
 if(!isProper&&!warned)add("noWarn",JSON.stringify([opt,r.v]));if(isProper&&warned)add("falseWarn",JSON.stringify([opt,r.v,r.w]));
 if(o.v===undefined||Math.abs(o.v-r.v)>1e-6){const op=o.v!==undefined&&o.v>=0&&o.v<=1&&(which==="p1"?o.v<known:o.v>known)&&Math.abs(f(o.v))<1e-6;if(op)add("diffOldProper",JSON.stringify([opt,r.v,o.v,proper]));else c.diffOld++}
 c.ok++}
console.log(c);for(const k in ex)console.log(k,"\n  "+ex[k].join("\n  "));
