import {N,O,rng,tr} from './h5.mjs';
const r=rng(77);const st={};const ex={};
const J=x=>JSON.stringify(x,(k,v)=>k==='modsGiven'?undefined:typeof v==='number'&&!Number.isFinite(v)?String(v):v);
const cmp=(nm,f)=>{const a=tr(()=>f(N)),b=tr(()=>f(O));const s=st[nm]??={n:0,same:0,diff:0};s.n++;if(J(a)===J(b))s.same++;else{s.diff++;(ex[nm]??=[]).length<1&&ex[nm].push([J(a).slice(0,160),J(b).slice(0,160)])}};
for(let q=0;q<700;q++){const k=8+Math.floor(12*r.u()),x=Array.from({length:k},()=>+(r.n()).toFixed(2)),g=x.map((_,i)=>'abc'[i%3]);
const s=x.map(()=>+(.15+.15*r.u()).toFixed(3)),v=s.map(z=>z*z),y=x.map((z,i)=>+(.2+.3*z+.25*r.n()+s[i]*r.n()).toFixed(3)),mods=x.map((z,i)=>[z,i%2]);
const m=['REML','ML','DL','PM','EB','SJ'][q%6];
cmp('rma',l=>l.rma(y,v,{method:m}));cmp('rma mods',l=>l.rma(y,v,{method:m,mods,test:q%2?'knha':'z'}));
cmp('predictRma',l=>l.predictRma(l.rma(y,v,{method:m,mods}),{newmods:[[.5,1],[1,0]]}));
cmp('robust',l=>l.robustRma(l.rma(y,v,{method:m,mods}),x.map((_,i)=>i>>1)));
cmp('metagen',l=>l.metagen(y,s,{methodTau:m}));
if(q<300){const data={id:x.map((_,i)=>i),s:x.map((_,i)=>i>>1),o:x.map((_,i)=>'ab'[i%2])};
cmp('rmaMv',l=>l.rmaMv(y,v,{random:'~1|id',data,mods}));cmp('predictRmaMv',l=>l.predictRmaMv(l.rmaMv(y,v,{random:'~1|s/id',data,mods}),{newmods:[[.5,1]]}));cmp('rmaMv CS',l=>l.rmaMv(y,v,{random:'~o|s',struct:'CS',data}));}
if(q<250){const n=x.map(()=>30+Math.floor(60*r.u())),e=n.map(z=>2+Math.floor(z*(.1+.2*r.u()))),n2=n.map(z=>z+5),e2=n2.map(z=>2+Math.floor(z*(.1+.2*r.u())));
cmp('metaprop',l=>l.metaprop(e,n));cmp('metapropGlmm',l=>l.metapropGlmm(e,n));
if(q<60&&typeof N.rmaGlmm==='function')for(const model of ['UM.FS','UM.RS','CM.EL'])cmp('rmaGlmm '+model,l=>l.rmaGlmm({measure:'OR',ai:e,n1i:n,ci:e2,n2i:n2,model}))}
cmp('genq',l=>l.genqInterval?.(y,v,v.map(z=>1/z),.95));}
console.table(st);console.log(ex);
for(const k of [20,200,1000]){const v=Array.from({length:k},()=>.02+.05*r.u()),y=v.map(z=>r.n()*Math.sqrt(z+.05));for(const l of [N,O]){const n=k===20?200:k===200?10:1;l.rma(y,v);const t=performance.now();for(let i=0;i<n;i++)l.rma(y,v);console.log('rma k',k,l===N?'new':'old',((performance.now()-t)/n).toFixed(2),'ms')}}
