export function crossings(x,y){ // exhaustive, distinct values; returns [[sLow,sHigh]] intervals of zero crossing upward, AB-mean incremental
 const m=x.length,n=y.length,NN=m+n;const sc=r=>Math.min(r,NN+1-r);
 const P=[];for(let i=0;i<m;i++)for(let j=0;j<n;j++){const q=x[i]/y[j];if(q>0)P.push([q,i])}P.sort((a,b)=>a[0]-b[0]);
 const s0=P[0][0]/2;const v=x.map(a=>a/s0);const all=v.concat(y).map((a,i)=>[a,i]).sort((a,b)=>a[0]-b[0]);const rk=new Array(NN);all.forEach((a,k)=>rk[a[1]]=k+1);
 let S=0;for(let i=0;i<m;i++)S+=sc(rk[i]);let tot=0;for(let r=1;r<=NN;r++)tot+=sc(r);const mean=tot*m/n/ (NN/n);
 const out=[],tr=[];let neg=S<mean?0:undefined,pos=0,npos=0,nneg=0;
 for(let k=0;k<P.length;k++){const i=P[k][1];const nr=rk[i]+(x[i]>0?-1:1);S+=sc(nr)-sc(rk[i]);rk[i]=nr;const f=S-mean;if(k<6||k>P.length-6)tr.push(+f.toFixed(2));if(f<-1e-9){neg=k;nneg++}else if(f>1e-9){npos++;if(neg!==undefined){out.push([P[neg+1>k?k:neg+1][0],P[k][0]]);neg=undefined}}}
 return {out,npos,nneg,lo:P[0][0],hi:P[P.length-1][0],n:P.length,trace:tr.join(" ")};}
