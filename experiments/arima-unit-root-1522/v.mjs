import {caseOf} from "/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/src/cases.mjs";import {writeFileSync} from "node:fs";
const N=await import(process.env.T+"/next.mjs");
const C={"16001504":["0.829374874562895751648474557065","0.170625125435456769432554741113","-1.40113600524506014798348404671","0.401136067511219518065106826956"],
"70000946":["0.779489090320099464430244583334","-1.40057404382402996742146001208","0.429800210015332526184150293443","-0.27020437189089150117965310177"],
"2400010359":["0.999684749315399697402547758962","0.000315250684600302597066600003","-0.99999869770410202677013194277"],
"2600003692":["0.357030886640182656210995259901","0.642969113359817343788867015444","-0.15722263481160374096901695664","-0.84277069869131146945456019960","0.463783334435075114909893188426"],
"2600018182":["1.845957146125903891265480155330","-0.84595714612590422881803859083","-1.97879300163465909709921017904","0.999999992402535947405937323032"]};
const out=[];for(const id in C){const c=caseOf("arima#"+id),y=c.frames.d.y,d=c.args.order[1];console.log(id,JSON.stringify(c.args),y.length,"na",y.filter(v=>v===null).length);
 let f;try{f=N.arima(y.map(v=>v===null?NaN:v),c.args)}catch{}
 if(d||c.args.seasonal?.order?.[0]||c.args.seasonal?.order?.[1])console.log("  not handled by exact.py as is");
 out.push({id,y:y.map(v=>v===null?null:String(v)),args:c.args,pts:[["theirs",0,C[id]],...(f?[["ours",f.loglik,f.coef.map(String)]]:[])]})}
writeFileSync(process.env.T+"/iss/pts-v.json",JSON.stringify(out));
