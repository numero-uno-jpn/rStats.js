import fs from "node:fs";
const L=await import(`${process.env.T}/next.mjs`);
const EPS=1e-9;
const solve=(A,b)=>{const n=b.length,M=A.map((r,i)=>[...r,b[i]]);for(let c=0;c<n;c++){let p=c;for(let r=c+1;r<n;r++)if(Math.abs(M[r][c])>Math.abs(M[p][c]))p=r;if(Math.abs(M[p][c])<1e-9)return;[M[c],M[p]]=[M[p],M[c]];for(let r=0;r<n;r++)if(r!==c){const f=M[r][c]/M[c][c];if(f)for(let k=c;k<=n;k++)M[r][k]-=f*M[c][k];}}return M.map((r,i)=>r[n]/r[i]);};
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
// all the paths: each yields {limit, choices}
function paths(X,y,j,tau,b0,zero,dir,crit){
  const n=y.length,xj=X.map(r=>r[j]),xr=X.map(r=>r.filter((_,k)=>k!==j)),q=xr[0].length;
  const G=Array.from({length:q},(_,a)=>Array.from({length:q},(_,b)=>xr.reduce((s,r)=>s+r[a]*r[b],0)));const co=solve(G,Array.from({length:q},(_,a)=>xr.reduce((s,r,i)=>s+r[a]*xj[i],0)));
  const xt=xj.map((v,i)=>v-dot(xr[i],co)),scale=Math.sqrt(tau*(1-tau)*xt.reduce((s,v)=>s+v*v,0));
  let up=0,down=0;for(const v of xt)if(v>0){up+=v*tau;down+=v*(1-tau)}else{up-=v*(1-tau);down-=v*tau}
  if((dir<0?up:down)/scale<crit*(1-1e-12))return [{limit:dir*Infinity,ch:[]}];
  const lines=B=>{const xb=B.map(i=>xr[i]),u=solve(xb,B.map(i=>y[i])),v=solve(xb,B.map(i=>xj[i]));if(!u)return;return{c:y.map((yi,i)=>yi-dot(xr[i],u)),d:xj.map((w,i)=>{const e=w-dot(xr[i],v);return Math.abs(e)<1e-12?0:e})}};
  const dual=(B,pos)=>{const rhs=new Array(q).fill(0),S=new Set(B);for(let i=0;i<n;i++){const c=(1-tau)-(!S.has(i)&&pos[i]?1:0);for(let k=0;k<q;k++)rhs[k]+=c*xr[i][k]}const a=solve(Array.from({length:q},(_,k)=>B.map(i=>xr[i][k])),rhs);return a&&a.every(v=>v>-EPS&&v<1+EPS)?a:undefined};
  const stat=(B,pos,a)=>{const m=new Map(B.map((i,k)=>[i,k]));let s=0;for(let i=0;i<n;i++)s+=xt[i]*((m.has(i)?a[m.get(i)]:pos[i]?1:0)-(1-tau));return s/scale};
  const target=dir<0?crit:-crit,past=t=>dir<0?t>=target:t<=target,out=[];
  const starts=[];
  for(const lv of zero){const B=zero.filter(i=>i!==lv),ln=lines(B);if(!ln)continue;const s=y.map((_,i)=>{const r=ln.c[i]-b0*ln.d[i];return zero.includes(i)?-dir*ln.d[i]>0:r>0});const a=dual(B,s);if(!a)continue;let v=0;const m=new Map(B.map((i,k)=>[i,k]));for(let i=0;i<n;i++)v+=xj[i]*(m.has(i)?a[m.get(i)]:s[i]?1:0);starts.push({B,s,a,score:-dir*v,lv,info:{pos:s[lv],rate:Math.abs(ln.d[lv]),lv}})}
  const top=Math.max(...starts.map(s=>s.score));const S=starts.filter(s=>s.score>top-1e-8);
  const walk=(B,s,a,b,t,ch,depth)=>{
    if(out.length>200)return;
    for(let it=0;it<400;it++){
      if(past(t)&&depth===0&&it===0){out.push({limit:b0,ch});return}
      const {c,d}=lines(B),S=new Set(B);let st=Infinity,k=-1;for(let i=0;i<n;i++){if(S.has(i)||d[i]===0)continue;const h=(c[i]/d[i]-b)*dir;if(h>1e-10*(1+Math.abs(b))&&h<st){st=h;k=i}}
      if(k<0){out.push({limit:dir*Infinity,ch});return}
      const nx=b+dir*st,fl=s.map((v,i)=>i===k?!v:v),kp=dual(B,fl);let opts=[];
      if(kp)opts=[{B,s:fl,a:kp}];
      else for(const lv of B){const C=B.map(i=>i===lv?k:i),lc=lines(C);if(!lc)continue;const g=fl.map((v,i)=>i===lv?-dir*lc.d[i]>0:v),aa=dual(C,g);if(aa)opts.push({B:C,s:g,a:aa,info:{pos:g[lv],rate:Math.abs(lc.d[lv]),lv,al:a[B.indexOf(lv)],ent:s[k]}})}
      if(!opts.length){out.push({limit:NaN,ch});return}
      const go=o=>{const nt=stat(o.B,o.s,o.a),c2=opts.length>1?[...ch,{at:"pivot",o:opts.map(z=>z.info),took:opts.indexOf(o)}]:ch;if(past(nt)){out.push({limit:b+(nx-b)*(target-t)/(nt-t),ch:c2});return}return {nt,c2}};
      if(opts.length===1){const r=go(opts[0]);if(!r)return;({B,s,a}=opts[0]);b=nx;t=r.nt;continue}
      for(const o of opts){const r=go(o);if(r)walk(o.B,o.s,o.a,nx,r.nt,r.c2,depth+1)}return;
    }};
  for(const o of S)walk(o.B,o.s,o.a,b0,stat(o.B,o.s,o.a),S.length>1?[{at:"start",o:S.map(z=>z.info),took:S.indexOf(o)}]:[],0);
  return out;
}
const same=(a,b)=>(!Number.isFinite(a)||Math.abs(a)>1e90)?(Math.abs(b)>1e90&&Math.sign(a)===Math.sign(b)):Math.abs(a-b)<1e-6*(1+Math.abs(b));
const tally={},rules={};let tot=0,js=0,uniq=0,uniqOk=0,none=0,amb=0,irr=0;const starts={};
for(const l of fs.readFileSync(`${process.env.T}/rqb.out`,"utf8").trim().split("\n")){
  const [id,kind,tau,p,xs,ys,es,lo,hi]=l.split("|"),P=+p,x=xs.split(",").map(Number),y=ys.split(",").map(Number),e=es.split(",").map(Number);const X=y.map((_,i)=>x.slice(i*P,i*P+P));
  const R=[lo.split(",").map(Number),hi.split(",").map(Number)];const zero=y.map((v,i)=>i).filter(i=>Math.abs(y[i]-dot(X[i],e))<1e-8);if(zero.length!==P){irr++;continue}
  const df={y};for(let j=1;j<P;j++)df["v"+j]=X.map(r=>r[j]);let sm;try{sm=L.rqSummary(L.rq("y ~ "+Object.keys(df).slice(1).join("+"),df,{tau:+tau}),{se:"rank"}).coefficients}catch(err){sm=null}
  if(sm&&sm.some((c,j)=>Math.abs(c.estimate-e[j])>1e-7*(1+Math.abs(e[j])))){tally.otherEstimate=(tally.otherEstimate??0)+1;continue}
  for(let j=0;j<P;j++)for(const dir of [-1,1]){const r=R[dir<0?0:1][j];tot++;const k=kind;tally[k]??=[0,0,0];tally[k][0]++;
    const ok=sm&&same(dir<0?sm[j].lower:sm[j].upper,r);if(ok){js++;tally[k][1]++}
    const ps=paths(X,y,j,+tau,e[j],zero,dir,L.qt(.95,y.length-P)),hit=ps.filter(z=>same(z.limit,r));if(hit.length)tally[k][2]++;else none++;
    if(!hit.length||hit.length===ps.length)continue;amb++;
    // decisions common to all the paths that give R's limit: first decision only
    const f=ps[0].ch[0],good=new Set(hit.map(h=>h.ch[0].took));if(good.size!==1||f.o.length<2)continue;const w=[...good][0],o=f.o,key=f.at+(dir<0?"-":"+");const u=rules[key]??={n:0};u.n++;
    const test=(nm,v)=>{u[nm]??=0;if(v)u[nm]++};const ot=o.filter((_,i)=>i!==w),W=o[w];
    test("lvRow min",ot.every(z=>z.lv>W.lv));test("posUnique",ot.every(z=>z.pos!==W.pos));test("pos",W.pos&&ot.every(z=>!z.pos));test("neg",!W.pos&&ot.every(z=>z.pos));test("rate>",ot.every(z=>z.rate>W.rate+1e-9));test("rate<",ot.every(z=>z.rate<W.rate-1e-9));if(W.al!==undefined){test("al>",ot.every(z=>z.al<W.al-1e-9));test("al<",ot.every(z=>z.al>W.al+1e-9));}
  }}
console.log({tot,js,none,amb,irr},tally,rules);
