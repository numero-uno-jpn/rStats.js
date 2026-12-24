import {N,O,rng,T,show} from "./u.mjs";
const u=rng(3),n=90;
const X=[],W=[],Z=[],G=[],Y=[],w=[],B=[],yb=[];
for(let i=0;i<n;i++){X.push(+(5+2*u.n()).toFixed(2));W.push(+(10+u.n()).toFixed(2));Z.push(+(3+u()).toFixed(2));G.push(["a","b","c"][u.i(3)]);w.push(1+u.i(3));B.push(u()<.5);
Y.push(X[i]*(1+.3*W[i]+.5*Z[i]*(G[i]=="b"))+Z[i]+u.n());yb.push(+(u()<1/(1+Math.exp(-(X[i]-5)*(W[i]-9)))))}
const d={X,W,Z,G,Y,w,B,yb,Xt:X.map(x=>x>5?"T":"C"),Xb:X.map(x=>x>5),X01:X.map(x=>+(x>5)),W01:W.map(x=>+(x>10)),Wb:W.map(x=>x>10)};
const ss=(L,f,o,lo={},dd=d,g)=>T(()=>{const m=g?L.glm(f,dd,{family:g,...lo}):L.lm(f,dd,lo);const r=L.simSlopes(m,dd,{pred:"X",modx:"W",...o});return [...r.estimate,...r.se,...(r.johnsonNeyman?.bounds??[])].map(v=>+v.toPrecision(8))});
const cmp=(t,...a)=>{const x=ss(N,...a),y=ss(O,...a);show(t,x,JSON.stringify(x)==JSON.stringify(y)?"same":["OLD",y])};
const V={modxValues:[9,10,11]};








const rep=k=>d[k].flatMap((v,i)=>Array(w[i]).fill(v));const dr=Object.fromEntries(Object.keys(d).map(k=>[k,rep(k)]));



// slope by predict differences
const chk=(f,lo,hold,vals=[9,10.5])=>{const m=N.lm(f,d,lo??{});const mean=k=>N.mean(d[k]);
 const nd={};for(const k of Object.keys(d))nd[k]=[];for(const wv of vals)for(const x of [4,5]){nd.X.push(x);nd.W.push(wv);nd.Z.push(mean("Z"));nd.G.push("a");nd.B.push(false);for(const k of Object.keys(d))if(!["X","W","Z","G","B"].includes(k))nd[k].push(d[k][0])}
 const p=T(()=>N.predict(m,nd));const fit=p.fit??p;const s=T(()=>N.simSlopes(m,d,{pred:"X",modx:"W",modxValues:vals,johnsonNeyman:false}).estimate);
 show(f,s,Array.isArray(fit)?[fit[1]-fit[0],fit[3]-fit[2]]:p)};
for(const f of ["Y ~ X*W+X*Z","Y ~ X*W*Z","Y ~ X*W*G*Z","Y ~ X*W + I(X*W^2)+Z","Y ~ X*W+I(X*Z*W)","Y ~ X*W + X:G:Z","Y ~ X*W + B*X","Y ~ X*W+I(X*2)","Y ~ X*W+X:poly(Z,2)","Y ~ X*W+X:poly(W,2)","Y ~ X*W + X:I(W^2)","Y ~ X*W+X:log(Z)","Y ~ X*W+X:I(X*Z)","Y ~ X*W + X:factor(G)","Y ~ X*W+X:factor(B)"])chk(f);
chk("Y ~ X*W*G",{contrasts:{G:"contr.sum"}});chk("Y ~ X*W+X:G",{});
