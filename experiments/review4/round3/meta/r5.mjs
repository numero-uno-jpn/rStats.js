import*as R from"./ref.mjs";const L={};for(const n of["new","mid","old"]){L[n]=await import(`../lib/${n}.mjs`);L[n].setWarningHandler?.(()=>{})}
const cnt={};const ex={};for(let s=1;s<=1500;s++){const r=R.rng(s*31337);const D=2+Math.floor(r()*3),kind=["year","day","decyr","dose"][Math.floor(r()*4)];
 const g=()=>kind==="year"?1980+Math.floor(r()*45):kind==="day"?44000+Math.floor(r()*1000):kind==="decyr"?2000+Math.round(r()*2000)/100:Math.round(r()*1000)/10;
 const vals=[...new Set(Array.from({length:D},g))];const d=vals.length;const k=d+3+Math.floor(r()*8),X=Array.from({length:k},(_,i)=>i<d?vals[i]:vals[Math.floor(r()*d)]);
 const deg=d+Math.floor(r()*2);const style=Math.floor(r()*3),c=Math.round(100*X.reduce((a,b)=>a+b)/k)/100;
 const M=X.map(z=>style===0?Array.from({length:deg},(_,j)=>z**(j+1)):style===1?[...Array.from({length:deg-1},(_,j)=>z**(j+1)),(z-c)**(deg-1)]:Array.from({length:deg},(_,j)=>(z-c)**(j+1)));
 const y=X.map(()=>R.norm(r)),v=X.map(()=>.05+.2*r());
 for(const n in L)for(const fn of["rma","rmaMv"]){let q;try{const e=fn==="rma"?L[n].rma(y,v,{method:"DL",mods:M}):L[n].rmaMv(y,v,{mods:M});const p=(e.beta.rows??e.beta).length;q=p===d?"ok":p>d?"MORE":"less"}catch(e){q="E:"+e.message.slice(0,25)}const key=[kind,"style"+style,"d"+d,fn,n].join("|");(cnt[key]??={})[q]=(cnt[key][q]||0)+1;if(q!=="ok"&&n==="new"){const e=[kind,style,d,fn].join();if(!ex[e])ex[e]=[s,q,JSON.stringify(M.slice(0,d))]}}}
for(const k in cnt)if(Object.keys(cnt[k]).some(q=>q!=="ok"))console.log(k,JSON.stringify(cnt[k]));console.log(ex)
