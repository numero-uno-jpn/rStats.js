import {N,O,t,both,rng} from './h.mjs';
const r=rng(2),n=60,x=Array.from({length:n},()=>+(r()*5).toFixed(2)),f=x.map((_,i)=>'abc'[i%3]),o=x.map((v)=>String(1+Math.min(2,Math.floor(r()*2+v/3)))),y=x.map(v=>+(1/(1+Math.exp(-(v-2+r())))).toFixed(4)),w=x.map((v,i)=>+(v+r()).toFixed(2));
const d={x,f,o,y,w};
const F=(n,g,op={})=>both(n,L=>L.format(g(L),op));
F('clmConv',L=>L.clmConvergence(L.clm('o~x+f',d)));
F('clmConv ja',L=>L.clmConvergence(L.clm('o~x+f',d)),{locale:N.localeJa()});
F('clm',L=>L.clm('o~x+f',d));
F('betareg',L=>L.betareg('y~x',d));F('betaregSummary',L=>L.betaregSummary(L.betareg('y~x+f',d)));F('betaregSum prec',L=>L.betaregSummary(L.betareg('y~x|x',d)));
F('rq',L=>L.rqSummary(L.rq('w~x+f',d)));F('rlm',L=>L.rlm('w~x+f',d));
