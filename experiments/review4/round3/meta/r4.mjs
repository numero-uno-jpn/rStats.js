import*as R from"./ref.mjs";const L={};for(const n of["new","mid","old"]){L[n]=await import(`../lib/${n}.mjs`);L[n].setWarningHandler?.(()=>{})}
const gens={
 "days since 2000 from decimal year":z=>[z,z*365.25-2000*365.25],"decimal yr, (yr-2000)*12":z=>[z,(z-2000)*12],"F to C":z=>[z*1.8+32,z],"serial day->z":(z,X)=>{const m=X.reduce((a,b)=>a+b)/X.length,s=Math.sqrt(X.reduce((a,b)=>a+(b-m)**2,0)/(X.length-1));return[z,(z-m)/s]},
 "age=pub-birth":(z,X,i)=>[z,1950.5+i*0+0,z-1950.5],"x, w, x-w":(z,X,i,w)=>[z,w[i],z-w[i]],"x,w, x-w/3":(z,X,i,w)=>[z,w[i],(z-w[i])/3],"x+w total, parts":(z,X,i,w)=>[w[i],z-w[i],z],
 "log ratio":(z,X,i,w)=>[Math.log(z),Math.log(w[i]),Math.log(z/w[i])],"pct sum":(z,X,i,w)=>{const a=w[i]%1,b=(z%1)*(1-a);return[a,b,1-a-b]},"kelvin":z=>[z,z+273.15-2000-273.15],"ms":z=>[z*3.15576e10,z-2000]};
const cnt={};for(let s=1;s<=300;s++){const r=R.rng(s*31337);const k=6+Math.floor(r()*10),X=Array.from({length:k},()=>2000+Math.round(r()*2000)/100),w=X.map(z=>Math.round((z-5*r()-.5)*100)/100),y=X.map(()=>R.norm(r)),v=X.map(()=>.05+.2*r());
 for(const[g,f]of Object.entries(gens)){const M=X.map((z,i)=>f(z,X,i,w));for(const n in L)for(const fn of["rma","rmaMv"]){let q;try{const e=fn==="rma"?L[n].rma(y,v,{method:"DL",mods:M}):L[n].rmaMv(y,v,{mods:M});q=(e.beta.rows??e.beta).length}catch(e){q="E"}const key=[g,fn,n].join("|");(cnt[key]??={})[q]=(cnt[key][q]||0)+1;
  if(n==="new"&&fn==="rma"&&q!==(M[0].length===3?(g.startsWith("age")?2:3):2)&&!(gens[g].seen)){gens[g].seen=1;globalThis.ex=[g,s,q]; console.log("example",g,s,q)}}}}
for(const k in cnt)console.log(k,JSON.stringify(cnt[k]));
