import {N,M,O,rng,q} from "./h.mjs";
for(let s=+process.argv[2];s<+process.argv[3];s++){const u=rng(s*37+1),J=3+(u()<.4),m=8+Math.floor(u()*5),y=[],V=[],st=[],lv=[],g=[],h=[];const L=Array.from({length:J},(_,i)=>Array.from({length:i+1},()=>u.n()*.5));
 const part=u()<.5;for(let i=0;i<m;i++){const z=L.map(()=>u.n());for(let e=0;e<J;e++){if(part?!(e===i%J||e===(i+1)%J):u()<.2)continue;const v=.03+.1*u();lv.push(e);st.push(i);g.push(i%4);h.push(Math.floor(u()*3));y.push(+(L[e].reduce((g,h,jj)=>g+h*z[jj],0)+Math.sqrt(v)*u.n()).toFixed(3));V.push(+v.toFixed(3));}}
 const method=u()<.5?"ML":"REML",data={st:st.map(i=>"s"+i),lv:lv.map(l=>"L"+l),g:g.map(i=>"g"+i),h:h.map(i=>"H"+i)};const two=u()<.4;
 const nr=J*(J-1)/2;const rho=Array.from({length:nr},(_,i)=>i%2?null:[.5,-.4,.3,0][i%4]);const o={random:two?["~ lv | st","~ h | g"]:"~ lv | st",struct:"UN",rho,data,method};if(two)o.phi=[.5,null,.2];
 const tm=(n,f)=>{const a=performance.now();const r=q(f);console.log(s,J,part,two,y.length,n,(performance.now()-a)|0,r.err??"");return r;};
 for(const[n,l]of Object.entries({N,M,O})){const f=tm(n+" fit",()=>l.rmaMv(y,V,o));if(f.err)continue;console.log("   ll",f["fit.stats"][method].ll);const w=process.argv[4]??"rho";if(n!=="M")tm(n+" ci",()=>l.confintRmaMv(f,{[w]:w==="rho"?2:1}));}}
