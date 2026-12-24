import {makeCase} from "../../../../../../../rstats-fuzz/src/cases.mjs";import * as N from "../../../../../../../rstats-fuzz/lib/now.mjs";N.setWarningHandler?.(()=>{});
const [,,a,b]=process.argv,cnt={},ex=[];const inc=k=>cnt[k]=(cnt[k]??0)+1;const link={logistic:"logit",probit:"probit",cloglog:"cloglog",loglog:"loglog"};
for(let s=+a;s<=+b;s++){const c=makeCase("polr",s),g=c.args,d=c.frames.d;let p,q;const o=g.weights?{weights:"w"}:{};try{p=N.polrSummary(N.polr("y ~ "+g.terms.join(" + "),d,{method:g.method,...o}))}catch(e){inc("polr error");ex.push(s+" E "+e.message.slice(0,60));continue}
 try{q=N.clmSummary(N.clm("y ~ "+g.terms.join(" + "),d,{link:link[g.method],...o}))}catch(e){inc("clm error");continue}
 const val=(r)=>JSON.stringify(r);if(s===+a)console.log(Object.keys(p),val(p).slice(0,500),"\n",Object.keys(q),val(q).slice(0,500));
 const P=p.coefficients??[],Q=q.coefficients??[];const pm=new Map(P.map(e=>[e.term??e.name,e.stdError]));const qm=new Map(Q.map(e=>[e.term??e.name,e.stdError]));let bad=0,sep=0;for(const [k,v] of pm){const w=qm.get(k);if(w==null)continue;if(v>1e3||w>1e3||Number.isNaN(w))sep=1;else if(Math.abs(v/w-1)>1e-3)bad=1}inc(sep?"separated":bad?"se differ":"se same");if(bad&&!sep)ex.push(s)}
console.log(JSON.stringify(cnt),ex.slice(0,14).join(" | "));
