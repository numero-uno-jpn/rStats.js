import {N,M,O,rng,T} from './c.mjs';
const r=rng(2);const cnt={},ex={};const add=(k,v)=>{cnt[k]=(cnt[k]||0)+1;(ex[k]??=[]).length<4&&ex[k].push(JSON.stringify(v))};
const ref=(n,p1,p2,s,ts,strict)=>{const z=N.qnorm(s/ts,{lowerTail:false}),d=Math.abs(p1-p2),pb=(p1+p2)/2;const sd=Math.sqrt(p1*(1-p1)+p2*(1-p2)),a=z*Math.sqrt(2*pb*(1-pb));const q=(Math.sqrt(n)*d-a)/sd;return N.pnorm(q)+(strict&&ts==2?N.pnorm((Math.sqrt(n)*d+a)/sd,{lowerTail:false}):0)};
const t0=Date.now();
while(Date.now()-t0<45000){
 const n=[2,3,5,10,20,50,100,500,5000][Math.floor(r()*9)]+(r()<.2?.5:0),p1=Math.round(r()*98+1)/100,p2=Math.round(r()*98+1)/100;if(p1==p2)continue;const s=[.05,.01,.1,.025,.2][Math.floor(r()*5)],alternative=r()<.6?"two.sided":"one.sided",ts=alternative=="two.sided"?2:1,strict=r()<.3;
 const base={alternative,strict,sigLevel:s};const pw=[.5,.8,.9,.95,.3,.99][Math.floor(r()*6)];
 for(const [k,o] of [["p1",{n,p2,power:pw}],["p2",{n,p1,power:pw}],["n",{p1,p2,power:pw}],["power",{n,p1,p2}],["sig",{n,p1,p2,power:pw,sigLevel:null}]]){
  const opt={...base,...o};if(k=="sig")opt.sigLevel=null;else if(k!="power");
  const [a,m,b]=[N,M,O].map(L=>T(()=>L.powerPropTest(opt)));cnt["#"+k]=(cnt["#"+k]||0)+1;
  if(a.err){add(k+" err:"+a.err.slice(0,40)+(b.err?" (old err)":" (old ok"+(k[0]=="p"&&b[k]>=0&&b[k]<=1?" INSIDE)":" outside)")),[opt,b.err??b[k]]);
   if(/p[12]/.test(k)&&k!="power"){ // is there any root in [0,1]?
    const kn=k=="p1"?p2:p1;let mx=-1,mn=2;for(let i=0;i<=2000;i++){const v=ref(n,k=="p1"?i/2000:p1,k=="p2"?i/2000:p2,s,ts,strict);if(v==v){mx=Math.max(mx,v);mn=Math.min(mn,v)}}if(mx>pw&&mn<pw)add(k+" MISSED ROOT",[opt,mn,mx])}
   continue}
  if(b.err){add(k+" old err",[opt,b.err,a[k]]);continue}
  const v=k=="sig"?a.sigLevel:a[k],w=k=="sig"?b.sigLevel:b[k];
  if(Math.abs(v-w)>1e-5*Math.max(Math.abs(w),1e-3)){add(k+" differs"+(k[0]=="p"&&k!="power"?(w<0||w>1?" old outside":" OLD INSIDE"):""),[opt,v,w,a.warnings,b.warnings])}
  const P=ref(a.n,a.p1,a.p2,a.sigLevel,ts,strict);if(!(Math.abs(P-a.power)<1e-6))add(k+" residual",[opt,v,P,a.power]);
  if((a.warnings.length>0)!=(b.warnings.length>0))add(k+" warn differs",[opt,v,w,a.warnings,b.warnings]);
  if(k=="p1"&&v>p2&&!a.warnings.length||k=="p2"&&v<p1&&!a.warnings.length)add(k+" silent other side",[opt,v,w]);
  if((k=="p1"||k=="p2")&&a.warnings.length){ // a root on the proper side?
   let sg=0,found=false;for(let i=1;i<4000;i++){const kn=k=="p1"?p2:p1;const x=k=="p1"?kn*i/4000:kn+(1-kn)*i/4000;const g=ref(n,k=="p1"?x:p1,k=="p2"?x:p2,s,ts,strict)-pw;if(sg&&Math.sign(g)!=sg)found=true;sg=Math.sign(g)}if(found)add(k+" proper root missed",[opt,v])}
 }}
console.log(cnt);for(const k in ex)console.log(k,"\n   "+ex[k].join("\n   "));
