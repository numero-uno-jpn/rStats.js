const m=await import("./lib/new.mjs"),o=await import("./lib/old.mjs");for(const q of [m,o])q.setWarningHandler?.(()=>{});
let s=3;const u=()=>(s=(s*48271)%2147483647)/2147483647;let shown=0;const c={};
for(const [k,L] of [["old",o],["new",m]])for(const kind of ["差0なし同値なし","差0あり","同値だけ"]){s=3;let n=0,bad=0;for(let r=0;r<400;r++){const N=5+Math.floor(5*u());let d;
if(kind==="差0なし同値なし"){d=Array.from({length:N},()=>10*u()-4)}else{d=Array.from({length:N},()=>{let v=Math.floor(8*u())-3;return kind==="同値だけ"&&v===0?1:v});if(kind==="差0あり")d[0]=0}
try{const a=L.wilcoxTest(d,{confInt:true,exact:true}).confInt,b=L.wilcoxTest(d.map(v=>-v),{confInt:true,exact:true}).confInt;n++;if(Math.abs(a[0]+b[1])>1e-6||Math.abs(a[1]+b[0])>1e-6){bad++;if(k==="new"&&shown++<3)console.log(kind,JSON.stringify(d),a.slice(0,2),b.slice(0,2))}}catch(e){c[e.message.slice(0,70)]=(c[e.message.slice(0,70)]??0)+1}}
console.log(k,kind,"符号を反転して対称でない",bad,"/",n)}console.log(c);
