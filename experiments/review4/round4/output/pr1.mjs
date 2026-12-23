import {N,M,O,rng,nrm,T} from './c.mjs';
const r=rng(3),n=120;const v=f=>Array.from({length:n},(_, i)=>f(i));
const d={x:v(()=>nrm(r)+3),g:v(i=>["","a","b"][i%3]),h:v(i=>"pqr"[Math.floor(r()*3)]),n:v(()=>Math.round(r()*5)),b:v(()=>r()<.5)};
d.y=v(i=>["lo","mid","hi"][Math.min(2,Math.max(0,Math.floor(1.5+.4*(d.x[i]-3)+(d.g[i]=="a")*.6+nrm(r)*.8)))]);d.u=v(i=>1/(1+Math.exp(-(.5*(d.x[i]-3)+(d.g[i]=="a")*.5+nrm(r)*.6))));
const S=o=>o.err?"ERR "+o.err.slice(0,80):JSON.stringify(o,(k,z)=>typeof z=="number"?(Number.isFinite(z)?+z.toFixed(4):String(z)):z).slice(0,170);
const clone=o=>JSON.parse(JSON.stringify(o));
const nds={blankx:{x:["",3,null],g:["a","b","a"],h:["p","q","r"],n:[1,2,3],b:[true,false,true]},blankg:{x:[3,3,3],g:["","a",null],h:["p","p","p"],n:[1,1,1],b:[true,true,true]},blankh:{x:[3,3],g:["a","a"],h:["","p"],n:[1,1],b:[true,true]},allblankx:{x:["",""],g:["a","b"],h:["p","q"],n:[1,1],b:[true,true]},allblankh:{x:[3,3],g:["a","b"],h:["",""],n:[1,1],b:[true,true]},blankb:{x:[3,3],g:["a","b"],h:["p","q"],n:["",2],b:["",true]},newlev:{x:[3,3],g:["a","zz"],h:["p","q"],n:[1,2],b:[true,true]}};
const fmls=["x + g","x + h","x + I(g == \"\")","factor(g) + x","x + h + b + n","x*h + factor(n)","log(x + 9) + ifelse(g == \"\", 1, 0)"];
const mods={polr:[L=>f=>L.polr("y ~ "+f,d,{levels:{y:["lo","mid","hi"]}}),(L,m,nd)=>L.polrPredict(m,{newdata:nd,type:"probs"})],multinom:[L=>f=>L.multinom("y ~ "+f,d,{}),(L,m,nd)=>L.multinomPredict(m,{newdata:nd,type:"probs"})],betareg:[L=>f=>L.betareg("u ~ "+f,d),(L,m,nd)=>L.betaregPredict(m,{newdata:nd})],lm:[L=>f=>L.lm("x2 ~ "+f,{...d,x2:d.u}),(L,m,nd)=>L.predict(m,nd)],glm:[L=>f=>L.glm("u ~ "+f,d),(L,m,nd)=>L.glmPredict(m,{newdata:nd})]};
for(const [k,[fit,pred]] of Object.entries(mods))for(const f of fmls){const ms=[N,M,O].map(L=>T(()=>fit(L)(f)));if(ms[0].err){console.log(k,f,"FIT",ms.map(m=>m.err));continue}
 for(const [q,nd] of Object.entries(nds)){const o=[N,M,O].map((L,i)=>S(T(()=>pred(L,ms[i],nd))));const saved=S(T(()=>pred(N,clone(ms[0]),nd)));
 if(o[0]!=o[2]||saved!=o[0]||process.argv[2])console.log(k,"|",f,"|",q,"\n   N",o[0],o[1]==o[0]?"":"\n   M "+o[1],o[2]==o[0]?"":"\n   O "+o[2],saved==o[0]?"":"\n   SAVED "+saved)}}
