import {N,O,show} from "./u.mjs";
const g=["a","a","a","b","b","b"],x=[-1,0,1,-.9,.1,1.1];for(const s of [1,1e6,1e-6]){const f=N.naiveBayes({x:x.map(v=>v*s)},g);for(const q of [38.4,38.5,38.55,38.6])show(s,q,N.naiveBayesPredict(f,{x:[q*s]},{type:"raw"})[0],"exact",1/(1+Math.exp(-.5*(q-.1)**2+.5*q*q)));}
