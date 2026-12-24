import{N,O,G,f6,seed}from'./h.mjs';
const both=(k,f)=>{for(const[n,L]of[['1.49.2',N],['1.49.1',O]]){let r;try{r=f(L)}catch(e){r=e.message}console.log(k,n,JSON.stringify(f6(r)))}};
// TS1
seed(6);let l=0;const y=Array.from({length:60},(_,t)=>{l+=.3*G()+.1;return +(l+5*Math.sin(t*Math.PI/6)+G()).toFixed(2)});
const gap=y.map((v,t)=>t%12===5?NaN:v),am={order:[0,1,1],seasonal:[0,1,1],frequency:12};
const w=(L,z)=>{const f=L.forecastArima(z,am),c=L.forecastFromArima(f,{h:1});return[f.sigma2,c.upper[0][1]-c.lower[0][1]]};
both('TS1 gaps level 0',L=>w(L,gap));both('TS1 gaps +2000',L=>w(L,gap.map(v=>v+2000)));both('TS1 gaps +45000',L=>w(L,gap.map(v=>v+45000)));both('TS1 no gaps +45000',L=>w(L,y.map(v=>v+45000)));
// TS2
const d2=[[45002,45031,45065,45092,45122,45154,45183,45210,45245,45270,45303,45331,45365,45391,45421,45452,45482,45511,45543,45570,45603,45636,45661,45691,45722,45751,45780,45814,45843,45873,45905,45932,45962,45993,46021,46050,46080,46114,46145,46173,46201,46231,46260,46292,46321,46352,46384,46412,46440,46473,46506,46533],[50.58,49.09,48.39,50.95,50.18,50.86,50.3,50.33,50.86,52.21,48.41,49.89,52.2,49.51,48.98,49.36,51.56,49.39,48.76,50.27,49.12,50,50.2,49.48,49.22,48.28,47.4,48.83,48.81,51.07,49.1,49.07,49.4,48.94,48.37,50.11,49.21,50.28,49.83,50.9,48.88,50.96,49.86,50.68,50.86,51.78,51.71,49.49,49.62,51.58,51.43,51.48]];
for(const c of[0,45000])both('TS2 date-'+c,L=>{const f=L.forecastArima(d2[1],{order:[0,1,1],seasonal:[0,1,1],frequency:4,xreg:[d2[0].map(v=>v-c)]});return[f.sigma2,f.sigma2Mle,f.loglik]});
// TS3
const s=[10,12,15,20,25,30,33,32,27,20,14,11],m=Array.from({length:36},(_,t)=>s[t%12]+2*Math.floor(t/12));
const au=(L,z)=>{const f=L.autoArima(z,{frequency:12});return[f.coef,f.sigma2,L.forecastFromArima(f,{h:3}).mean]};
both('TS3 one missing (true 16,18,21)',L=>au(L,m.map((v,t)=>t===17?NaN:v)));both('TS3 none missing',L=>au(L,m));
// TS4
const y4=[49.57,49.92,48.98,50.79,NaN,50.35,51.45,51.62,50.94,49.24,NaN,51.15,51.53,51.47,NaN,51.06,50.89,51.69,54.48,53.62,53.77];seed(1);const nz=y4.map(()=>G()),st=y4.map((_,t)=>+(t>=18)),q=y4.map((_,t)=>(t-10)**2);
for(const[k,X]of[['step+noise',[st,nz]],['q+step+noise',[q,st,nz]]])both('TS4 '+k,L=>{const f=L.arima(y4,{order:[1,0,0],seasonal:{order:[0,1,0],period:4},xreg:X});return[f.coef,f.varCoef.map((r,i)=>r[i]),f.loglik,f.code,f.warnings.length]});
