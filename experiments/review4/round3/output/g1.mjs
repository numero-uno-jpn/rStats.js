import {L,N,O,M,js,t,u,z,short,seed} from "./common.mjs";
seed(+(process.argv[2]??2));const lu=(a,b)=>Math.exp(Math.log(a)+u()*Math.log(b/a));const T0=Date.now();const bad={},cnt={};
const test=(fn,truth,unk,extra)=>{const base={...truth,...extra};const pw=t(()=>N[fn]({...base,power:null}).power);if(!(pw>1e-4&&pw<.9999))return;cnt[fn+" "+unk]=(cnt[fn+" "+unk]??0)+1;const r=t(()=>N[fn]({...base,power:pw,[unk]:null}));const v=typeof r==="string"?NaN:r[unk];const back=typeof r==="string"?r:t(()=>N[fn]({...base,[unk]:v,power:null}).power);
 const wrong=typeof back==="string"||!(Math.abs(back-pw)<=.0051*Math.min(pw,1-pw));const side=fn==="powerPropTest"&&(unk==="p1"&&v>truth.p2||unk==="p2"&&v<truth.p1);
 if(wrong||side){const k=fn+" "+unk+(side?" SIDE":"");bad[k]=(bad[k]??0)+1;if(bad[k]<=4){const o=(m)=>t(()=>{const q=m[fn]({...base,power:pw,[unk]:null});return q[unk]});console.log(k,js({...base}),"pw",pw,"got",v,"power there",back,"mid",o(M),"old",o(O),js(r.warnings))}}};
while(Date.now()-T0<35000){
 const p1=u()<.6?lu(1e-6,.3):u(),p2=Math.min(1,p1*(1+lu(.01,10)));const a=u()<.5?.05:lu(1e-6,.2);const ex={alternative:u()<.5?"two.sided":"one.sided",strict:u()<.3};if(u()<.3){/*mirror*/}
 const n=lu(3,1e6);if(p2<1&&p2>p1)for(const k of ["p1","p2","n","sigLevel"])test("powerPropTest",{n,p1,p2,sigLevel:a},k,ex);
 const mir={p1:1-p2,p2:1-p1};if(p2<1)for(const k of ["p1","p2"])test("powerPropTest",{n,...mir,sigLevel:a},k,ex);
 const sd=lu(1e-6,1e6),d=sd*lu(.01,5);for(const k of ["n","delta","sd","sigLevel"])test("powerTTest",{n:2+lu(.1,1e4),delta:d,sd,sigLevel:a},k,{type:["two.sample","one.sample","paired"][Math.floor(u()*3)],alternative:ex.alternative});
 const wv=lu(1e-8,1e8);for(const k of ["n","groups","betweenVar","withinVar","sigLevel"])test("powerAnovaTest",{groups:2+Math.floor(u()*8),n:2+lu(.2,500),betweenVar:wv*lu(.001,3),withinVar:wv,sigLevel:a},k,{});
}
console.log(cnt,bad);
