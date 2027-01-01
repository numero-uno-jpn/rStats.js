import {caseOf} from "/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/src/cases.mjs";import {writeFileSync} from "node:fs";
const N=await import(process.env.T+"/next.mjs"),out=[];
for(const id of process.argv.slice(2)){const c=caseOf("arima#"+id),a=c.args,y=c.frames.d.y,x=y.map(v=>v===null?NaN:v);const o={id,y:y.map(v=>v===null?null:String(v)),args:a,pts:[]};
 const add=(nm,opt)=>{try{const f=N.arima(x,opt);o.pts.push([nm,f.loglik,f.coef.map(String)]);return f}catch{return undefined}};add("now",a);
 const d=N.arima(x,{...a,order:[a.order[0]-1,1,a.order[2]]}),ar=d.coef.slice(0,a.order[0]-1),rest=d.coef.slice(a.order[0]-1);
 for(const eps of[1e-4,1e-8,1e-12]){const r=1-eps;add("start "+eps,{...a,method:"ML",init:[...[...ar,0].map((v,i)=>v+(i===0?r:-r*ar[i-1])),...rest]})}
 if((a.seasonal?.order?.[0]??0)===0&&y.length<130)out.push(o);else console.log("skip",id,JSON.stringify(a),y.length)}
writeFileSync(process.env.T+"/iss/pts-"+process.argv[2]+".json",JSON.stringify(out));
