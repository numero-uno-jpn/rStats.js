import {L,N,O,M,js,t,u,z,short,seed} from "./common.mjs";
import {crossings} from "./e2lib.mjs";
import * as D from "./dbg.mjs";
seed(8);let shown=0;
for(let i=0;i<400&&shown<6;i++){const n=52+Math.floor(u()*8),k=Math.exp(z()*.3);const x=Array.from({length:n},()=>k*(5+Math.abs(z())*.5)),y=Array.from({length:n},()=>5+Math.abs(z())*.5);const E=crossings(x,y);const r=D.ansariTest(x,y,{confInt:true});const e=r.estimate;
 if(E.out.length&&!E.out.some(([a,b])=>e>=a-2e-4&&e<=b+2e-4)){shown++;console.log("n",n,"DBG",js(DBG),js(DBG2),"est",e,"mid",M.ansariTest(x,y,{confInt:true}).estimate,"old",O.ansariTest(x,y,{confInt:true}).estimate,"ci",js(r.confInt),"lo",E.lo,"hi",E.hi,"neg",E.nneg,"pos",E.npos,"firstsigns",E.trace,"cross",js(E.out.slice(0,4)),js(r.warnings))}}
