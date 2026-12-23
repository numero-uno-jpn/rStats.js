import{N,O,U,G,T,f6,seed,solve,rd,ad}from'./h.mjs';
seed(8);
// naKalman vs direct conditioning with fitted variances
let w=0,c=0,msgs=0;const lim=Date.now()+25000;while(Date.now()<lim){c++;const type=['level','trend','BSM'][c%3];const f=type=='BSM'?4:1;const n=12+Math.floor(U()*18);let l=0,b=0;const lev=[0,2000,45000][Math.floor(U()*3)],sc=[1e-6,1,1e6][Math.floor(U()*3)];const x=Array.from({length:n},(_,t)=>{b+=.2*G();l+=b+G();return sc*(lev+l+(f>1?3*Math.sin(t*Math.PI/2):0)+G())}).map(v=>U()<.2?NaN:v);if(U()<.3)x[0]=NaN;if(U()<.3)x[0]=x[1]=NaN;if(U()<.3)x[n-1]=NaN;
 const r=T(()=>N.naKalman(x,{type,frequency:f}));if(r.err){if(msgs++<5)console.log(r.err,JSON.stringify(x));continue}
 const z=x.slice();const fo=x.find(v=>!Number.isNaN(v));if(Number.isNaN(z[0]))z[0]=fo;const fit=N.structTS(z,{type,frequency:f});
 const co=Object.values(fit.coef);const y=z.map(v=>(v-fo));const vv=y.filter(v=>!Number.isNaN(v));const mv=vv.reduce((a,v)=>a+v,0)/vv.length;const vx=vv.reduce((a,v)=>a+(v-mv)**2,0)/(vv.length-1)/100;
 // signal s_t = level+sea; cov of signal by state recursion, state0 var 1e6*vx (a0 first obs = 0 shift)
 const p=type=='level'?1:type=='trend'?2:5;const Tm=Array.from({length:p},()=>Array(p).fill(0));Tm[0][0]=1;if(p>1){Tm[0][1]=1;Tm[1][1]=1}if(p>2){Tm[2][2]=Tm[2][3]=Tm[2][4]=-1;Tm[3][2]=1;Tm[4][3]=1}
 const V=Array(p).fill(0);V[0]=co[0]/vx;if(p>1)V[1]=co[1]/vx;if(p>2)V[2]=co[2]/vx;const eps=co[co.length-1]/vx;const Z=Array(p).fill(0);Z[0]=1;if(p>2)Z[2]=1;
 const mm=(A,B)=>A.map(r=>B[0].map((_,j)=>r.reduce((a,v,k)=>a+v*B[k][j],0))),tr=A=>A[0].map((_,j)=>A.map(r=>r[j]));
 let P=Array.from({length:p},(_,i)=>Array.from({length:p},(_,j)=>1e6));const Ps=[];for(let t=0;t<n;t++){P=mm(mm(Tm,P),tr(Tm)).map((r,i)=>r.map((v,j)=>v+(i==j?V[i]:0)));Ps.push(P)}
 const cov=Array.from({length:n},()=>Array(n));for(let i=0;i<n;i++){let A=Ps[i];for(let j=i;j<n;j++){if(j>i)A=mm(Tm,A);cov[i][j]=cov[j][i]=Z.reduce((a,u,q)=>a+u*Z.reduce((b,v,s)=>b+A[q][s]*v,0),0)}}
 const o=y.map((v,i)=>Number.isNaN(v)?-1:i).filter(i=>i>=0);const X=solve(o.map(i=>o.map(j=>cov[i][j]+(i==j?eps:0))),o.map(i=>[y[i]])).X;
 const s=y.map((_,t)=>o.reduce((a,i,k)=>a+cov[t][i]*X[k][0],0)+fo);const sd=Math.sqrt(vx*100);const d=Math.max(...x.map((v,i)=>Number.isNaN(v)?Math.abs(r[i]-s[i])/sd:Math.abs(r[i]-v)));if(d>1e-4&&msgs++<8)console.log('NAK',type,n,d,f6(co),f6(r.filter((_,i)=>Number.isNaN(x[i]))),f6(s.filter((_,i)=>Number.isNaN(x[i]))));w=Math.max(w,d)}
console.log('naKalman worst',w,c);
// bias adj
const y=Array.from({length:40},(_,t)=>Math.exp(2+.03*t+.2*G()));
for(const lam of[0,.5,-.5]){const f=N.ets(y,{lambda:lam,biasadj:true});for(const h of[3]){const a=N.forecastEts(f,{h});const b=N.forecastEts(f,{h,biasadj:false});console.log(lam,f.method,f6(a.mean),f6(b.mean),f6(a.variance??null),f6(a.upper))}}
const ys=Array.from({length:48},(_,t)=>Math.exp(2+.02*t+.3*Math.sin(t*Math.PI/2)+.1*G()));
for(const method of['ets','arima']){const a=N.forecastStlm(N.stlm(ys,{frequency:4,lambda:0,biasadj:true,method}),{h:4}),b=N.forecastStlm(N.stlm(ys,{frequency:4,lambda:0,method}),{h:4});const z=1.959963985;const v=b.mean.map((m,i)=>((Math.log(b.upper[i][1])-Math.log(m))/z)**2);console.log(method,f6(a.mean),'expect',f6(b.mean.map((m,i)=>m*(1+v[i]/2))))}
// levels
for(const lv of[[.8,.95],[.005],[0],[1],[80,.95],[99.99],[100]]){for(const nm of['forecast','ses','naive']){const r=T(()=>N[nm](y,{h:1,level:lv}));process.stdout.write(nm+' '+JSON.stringify(lv)+' '+(r.err??JSON.stringify(r.level)+f6(r.upper))+' | ')}console.log()}
