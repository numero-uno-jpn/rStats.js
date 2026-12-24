import {N,M,O,tr,crit} from './lib.mjs';
const d={"y":[8.11,-2.23,6.63,2.70,1.69,3.60,-0.18,7.10,1.47,2.52,5.98,0.26,5.42,1.77,-2.08,3.52,-0.86,32.90,2.43,-0.73,3.57,-0.86,4.47,9.88,-1.38,7.94,-2.51,1.37,-0.99,-1.42],"x":[1.82,-1.18,-1.76,-0.70,-0.26,-1.17,1.68,-0.12,1.23,0.65,0.64,-0.54,-0.51,0.58,-1.55,-0.05,-0.79,-23.11,-0.60,0.14,-0.07,-0.23,-0.07,-25.38,-0.17,1.34,-0.81,-0.02,0.04,-0.25],"g":["g0","g1","g2","g3","g4","g0","g1","g2","g3","g4","g0","g1","g2","g3","g4","g0","g1","g2","g3","g4","g0","g1","g2","g3","g4","g0","g1","g2","g3","g4"],"h":["h0","h1","h2","h3","h4","h0","h3","h4","h2","h4","h0","h4","h0","h2","h0","h3","h2","h1","h4","h1","h1","h3","h4","h2","h0","h2","h1","h4","h1","h0"]};
for(const [k,D] of [['new',N],['mid',M],['old',O]])for(const s of [undefined,[1.77,1.53]]){const f=D.lmer('y~x+(1|g)+(1|g:h)',d,{REML:false,...(s?{start:s}:{})});console.log(k,s,f.theta,f.logLik,f.fixef,f.coefTable.stdError)}
// F2
const e={y:[-1.04,2.56,0.0,0.14,0.70,-1.82,-0.89,-0.05],x:[995,1001,1002,1000,994,999,1003,1004],g:['0','1','2','3','4','5','6','0']};
for(const [k,D] of [['new',N],['mid',M],['old',O]]){const f=tr(()=>D.lmer('y~x+(0+x|g)',e,{REML:false}));console.log(k,f.err??[f.theta[0],f.logLik,f.sigma,f.coefTable.stdError,f.messages,f.warnings])}
for(const [k,D] of [['new',N],['old',O]])console.log(k,'x-1000',tr(()=>D.lmer('y~x+(0+x|g)',{...e,x:e.x.map(v=>v-990)},{REML:false})).err);
const c=crit(e.y,e.x.map(v=>[1,v-1000]),e.x,e.g,e.y.map(()=>1),false);console.log([.01,1,1e2,1e4,1e6].map(t=>[t,-c(t)/2]));
// F1
const q={y:[1.46,0.81,-4.89,12.35,0.38,-18.14,7.28,1.06,2.64],x:[-0.93,1.75,0.70,-0.96,-0.42,1.46,0.75,-0.14,-0.19],g:['0','1','2','3','4','5','6','7','4'],w:[1,30,30,1,.1,.1,1,.1,2]};
const f=N.lmer('y~x+(1|g)',q,{REML:false,weights:q.w});const c2=crit(q.y,q.x.map(v=>[1,v]),q.y.map(()=>1),q.g,q.w,false);console.log('F1',f.theta,f.logLik,f.messages,f.warnings,[1.98,100,1e4,1e5,1e6].map(t=>[t,-c2(t)/2]));
const z={y:[1,3,2,5,4,2.5,6],x:[2,3,5,7,8,9,4],g:['a','b','c','d','e','f','a']};for(const m of [1,1e-4,1e4])console.log('unit',m,tr(()=>{const f=N.lmer('y~x+(0+x|g)',{...z,x:z.x.map(v=>v*m)},{REML:false});return [f.theta[0]*m,f.logLik]}));
const S=N.simulateLmer(N.lmer('y~x+(1|g)',d),{nsim:30,seed:3}),R=N.lmer('y~x+(1|g)',d),b=N.bootMerLmer(R,q=>[q.logLik],{nsim:30,seed:3});let w=0;for(let i=0;i<30;i++){if(Math.abs(N.lmer('y~x+(1|g)',{...d,y:S[i]}).logLik-b.t[i][0])>1e-6)w++}console.log('boot mismatches',w);
