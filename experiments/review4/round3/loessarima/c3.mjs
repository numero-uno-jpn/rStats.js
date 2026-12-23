import {load} from "./common.mjs";
const y=[5,9,2,7,6,11,3,9,8,NaN,5,10,8,14,6,13,11,15,9,14,12,18,10,16];const s=4;
const df=y.map((v,t)=>t<s?NaN:v-y[t-s]).filter(v=>!Number.isNaN(v));console.log("available seasonal differences",df.length,"mean square",df.reduce((a,v)=>a+v*v,0)/df.length);
for(const f of ["old","mid","new"]){const m=await load(f);const g=m.arima(y,{order:[0,0,0],seasonal:{order:[0,1,0],period:4},method:"CSS"});const h=m.arima(y,{order:[0,0,0],seasonal:{order:[0,1,0],period:4},method:"ML"});console.log(f,"CSS s2",g.sigma2,"nobs",g.nobs,"resid",g.residuals.map(v=>Number.isNaN(v)?"NaN":+v.toFixed(2)).join(" "),"| ML s2",h.sigma2,h.nobs);
// step whose only information is in differences CSS throws away
const x=y.map((_,t)=>+(t===12));try{const q=m.arima(y,{order:[0,0,0],seasonal:{order:[0,1,0],period:4},method:"CSS",xreg:[x]});console.log(f,"dummy12",q.coef,q.varCoef)}catch(e){console.log(f,e.message)}
const x2=y.map((_,t)=>+(t>=10));for(const k of ["CSS","ML"])try{const q=m.arima(y,{order:[0,0,0],seasonal:{order:[0,1,0],period:4},method:k,xreg:[x2]});console.log(f,k,"step10",q.coef,q.varCoef)}catch(e){console.log(f,e.message)}}
