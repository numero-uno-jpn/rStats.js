import {N,M,O,rng,T} from './c.mjs';
const f=(n,p1,p2,s,ts,strict)=>N.powerPropTest({n,p1,p2,sigLevel:s,alternative:ts==2?"two.sided":"one.sided",strict}).power;
const show=(o,k)=>{const q=[N,M,O].map(L=>T(()=>{const z=L.powerPropTest(o);return [z[k],z.warnings]}));console.log(JSON.stringify(o),q.map(z=>z.err??JSON.stringify(z)).join(" | "));
 const ts=o.alternative=="two.sided"?2:1;const roots=[];let pv;for(let i=1;i<2000;i++){const x=i/2000;const kn=k=="p1"?o.p2:o.p1;if(Math.abs(x-kn)<1e-9){pv=undefined;continue}const g=f(o.n,k=="p1"?x:o.p1,k=="p2"?x:o.p2,o.sigLevel,ts,o.strict)-o.power;if(pv!==undefined&&Math.sign(g)!=Math.sign(pv))roots.push(x);pv=g}console.log("    roots near",roots.join(", "))};
show({alternative:"one.sided",strict:true,sigLevel:.01,n:10.5,p1:.95,power:.95},"p2");
show({alternative:"two.sided",strict:false,sigLevel:.01,n:20,p1:.95,power:.99},"p2");
show({alternative:"two.sided",strict:false,sigLevel:.1,n:20.5,p2:.32,power:.9},"p1");
show({alternative:"two.sided",strict:false,sigLevel:.05,n:100,p2:.02,power:.3},"p1");
show({alternative:"two.sided",strict:false,sigLevel:.05,n:50,p2:.04,power:.3},"p1");
show({alternative:"two.sided",strict:false,sigLevel:.05,n:50,p2:.04,power:.8},"p1");
show({alternative:"two.sided",strict:false,sigLevel:.05,n:50,p2:.1,power:.8},"p1");
show({alternative:"two.sided",strict:false,sigLevel:.05,n:50,p2:.12,power:.8},"p1");
show({alternative:"two.sided",strict:false,sigLevel:.05,n:50,p2:.13,power:.8},"p1");
show({alternative:"two.sided",strict:false,sigLevel:.05,n:20,p1:.97,power:.99},"p2");
show({alternative:"two.sided",strict:false,sigLevel:.05,n:50,p1:.9,power:.8},"p2");
show({alternative:"two.sided",strict:false,sigLevel:.05,n:50,p1:.88,power:.8},"p2");
show({alternative:"two.sided",strict:false,sigLevel:.05,n:50,p1:.95,power:.8},"p2");
// scan: error though a root; silent other side; per known proportion at n, usual power
const R={};const r=rng(5);const seen={};for(let i=0;i<6000;i++){const k=r()<.5?"p1":"p2",kn=Math.round(r()*98+1)/100,o={n:[5,10,20,30,50,100][Math.floor(r()*6)],alternative:r()<.7?"two.sided":"one.sided",sigLevel:.05,power:[.8,.9][Math.floor(r()*2)],[k=="p1"?"p2":"p1"]:kn};
 const a=T(()=>N.powerPropTest(o)),b=T(()=>O.powerPropTest(o));let roots=[],pv;const ts=o.alternative=="two.sided"?2:1;for(let j=1;j<400;j++){const x=j/400;if(Math.abs(x-kn)<1e-9){pv=undefined;continue}const g=f(o.n,k=="p1"?x:kn,k=="p2"?x:kn,.05,ts,false)-o.power;if(pv!==undefined&&Math.sign(g)!=Math.sign(pv))roots.push(x);pv=g}
 const proper=roots.filter(x=>k=="p1"?x<kn:x>kn);const cat=k+" "+(a.err?"err"+(roots.length?" but root":""):( (k=="p1"?a.p1>kn:a.p2<kn)?"other side"+(a.warnings.length?" warned":" SILENT")+(proper.length?" PROPER EXISTS":""):"proper side"+(a.warnings.length?" WARNED":"")))+" old:"+(b.err?"err":b[k]<0||b[k]>1?"outside":Math.abs(b[k]-a[k])<1e-3?"same":"other");R[cat]=(R[cat]||0)+1;seen[cat]??=JSON.stringify([o,a[k]??a.err,b[k]??b.err,roots])}
console.log(R,seen);
