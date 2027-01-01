const R=await import("../../dist/index.js");
// 非心 t の分布関数を定義 P(Z+ncp <= t sqrt(V/df)) の数値積分で (Simpson)
const lg=x=>R.lgamma(x);function pnct(t,df,d){const f=u=>u<=0?0:Math.exp(Math.log(2)+(df-1)*Math.log(u)-u*u*df/2+(df/2)*Math.log(df/2)-lg(df/2))*R.pnorm(t*u-d);const n=40000,b=8,h=b/n;let s=f(0)+f(b);for(let i=1;i<n;i++)s+=f(i*h)*(i%2?4:2);return s*h/3}
const q=(x,y,his,J)=>{const m=a=>a.reduce((s,v)=>s+v,0)/a.length,v=a=>{const k=m(a);return a.reduce((s,e)=>s+(e-k)**2,0)/(a.length-1)};const a=v(x)/x.length,b=v(y)/y.length,t=(m(x)-m(y))/Math.sqrt(a+b),df=(a+b)**2/(a*a/(x.length-1)+b*b/(y.length-1)),s=Math.sqrt((v(x)+v(y))/2),k=s/Math.sqrt(a+b);
 const c=J?Math.exp(lg(df/2)-lg((df-1)/2)-.5*Math.log(df/2)):1;console.log("t",t,"df",df,"d",(m(x)-m(y))/s*c,his.map(h=>"上限 "+h+" → P="+pnct(t,df,h/c*k).toFixed(6)).join(" | "))};
q([6.8,7.6,6.5,12.1,7.5,6.6,9.2,7.3,10.1,6.7,6.8,7.1,3.4],[6.7,7.5,4.2,9.1,8.5,7.7,4.2,7.1,6.8,7.7,7.5,11.2,4.7],[0.951438400817021,0.9616171231495472],false);
q([48.3,55.3,83.5,42.3,63.4,45.7,59.1,62.1],[67.2,39.2,59.9,62.5,53.8,72.7,54.6,51.4],[0.9078240436911097,0.8836268151463389],true);
