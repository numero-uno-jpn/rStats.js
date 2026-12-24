const {wilcoxTest}=await import("/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/lib/now.mjs");
{const x=[1,2,2,4],y=[2,3,5,5];const r=wilcoxTest(x,y,{confInt:true});console.log('D0079 example',r.confInt,r.confLevel??r.confInt?.level);for(const m of [-4.5,-4,-3.5,-3,-2.5,-2,-1,0,.5,1,1.5,2,2.5,3])console.log(m,wilcoxTest(x,y,{mu:m}).pValue)}
let s=12345;const u=()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const z=()=>Math.sqrt(-2*Math.log(1-u()))*Math.cos(2*Math.PI*u());
for(const [m,n,sd] of [[5,5,1.5],[6,7,1.5],[8,8,2],[10,10,1.5],[15,15,2],[20,20,1.5]]){let ci=0,te=0,one=0,oneT=0;const R=2500;for(let i=0;i<R;i++){const x=Array.from({length:m},()=>Math.round(z()*sd)),y=Array.from({length:n},()=>Math.round(z()*sd));
 const r=wilcoxTest(x,y,{confInt:true});if(r.confInt[0]<=0&&r.confInt[1]>=0)ci++;if(r.pValue>0.05)te++;
 const o=wilcoxTest(x,undefined,{confInt:true});if(o.confInt[0]<=0&&o.confInt[1]>=0)one++;if(o.pValue>0.05)oneT++;}
 console.log(m,n,sd,'two: interval covers',ci/R,'test accepts',te/R,'| one: covers',one/R,'test accepts',oneT/R)}
