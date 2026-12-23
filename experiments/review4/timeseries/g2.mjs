import{N,O,U,G,T,f6,seed}from'./h.mjs';import{brute}from'./a1.mjs';
seed(5);const n=30;const y0=Array.from({length:n},(_,t)=>50+.3*t+G()+(t>=15?6:0)+(t==15?4:0));
const step=y0.map((_,t)=>+(t>=15)),pulse=y0.map((_,t)=>+(t==15));
const go=(nm,y,X,o)=>{for(const[k,L]of[['new',N],['old',O]]){const f=T(()=>L.arima(y,{...o,xreg:X}));const p=f.err?null:T(()=>L.predictArima(f,2,{newxreg:X.map(q=>[q[n-1],q[n-1]])}));console.log(nm,k,f.err??f6([f.coef,f.varCoef.map((r,i)=>Math.sqrt(r[i])),f.loglik,f.sigma2]),p?.err??f6(p?.pred??0))}
 // brute-force maximum over reg by GLS via levels with order (0,1,0): compare
};
const miss=k=>y0.map((v,t)=>k.includes(t)?NaN:v);
go('step+pulse full',y0,[step,pulse],{order:[0,1,0]});
go('step+pulse y16 NaN',miss([16]),[step,pulse],{order:[0,1,0]});
go('step+pulse y16 NaN (0,1,1)',miss([16]),[step,pulse],{order:[0,1,1]});
go('pulse y14,y16 NaN',miss([14,16]),[pulse],{order:[0,1,0]});
go('step y14 NaN',miss([14]),[step],{order:[0,1,0]});
go('step y14 NaN 011',miss([14]),[step],{order:[0,1,1]});
go('step y14 NaN 111',miss([14]),[step],{order:[1,1,1]});
go('same via (t>=15), swapped pulse (y16..)',miss([16]),[step.map((v,i)=>v-pulse[i]),pulse],{order:[0,1,0]});
const q=[1,2,3].map(k=>y0.map((_,t)=>+(t%4==k)));
go('seasonal D=1 step, sparse',miss([3,7,11,15,19]),[step,pulse],{order:[0,0,0],seasonal:{order:[0,1,0],period:4}});
console.log('-----');
const yr=c=>[y0.map((_,t)=>1990+t-c),y0.map((_,t)=>(1990+t-c)**2)];
for(const c of[0,2005]){go('year,year2,step, y14 NaN; year-'+c,miss([14]),[...yr(c),step],{order:[0,1,0]});go('(1,1,0) year-'+c,miss([14]),[...yr(c),step],{order:[1,1,0]});go('no missing year-'+c,y0,[...yr(c),step],{order:[1,1,0]})}
for(const c of[0,2005]){go('year2,step only, y14 NaN; year-'+c,miss([14]),[yr(c)[0],step],{order:[1,1,0]});}
const f=T(()=>N.forecastArima(miss([14]),{order:[1,1,0],xreg:[...yr(0),step]}));console.log(f6([f.coef,f.sigma2,f.varCoef]));
console.log('=====');
for(const c of[0,2005]){for(const ord of[[0,1,0],[1,1,0],[0,1,1]])go(ord+' years,step,pulse, y16 NaN; year-'+c,miss([16]),[...yr(c),step,pulse],{order:ord});go('date,step,pulse',miss([16]),[y0.map((_,t)=>(c?0:45000)+7*t),step,pulse],{order:[1,1,0]})}
