import {old,mid,nw,seed,u,z,gens} from "./lib.mjs";
const f=v=>Number.isFinite(v)?(+v.toPrecision(5)):String(v);
function show(nm,x,y,o={},nd){for(const [k,m] of [["old",old],["mid",mid],["new",nw]]){let r;try{r=m.loess(x,y,o)}catch(e){console.log(nm,k,"ERR",e.message);continue}console.log(nm,k,r.surface,"s",f(r.s),"enp",f(r.enp),"fit",r.fitted.slice(0,22).map(f).join(),nd?"pred "+m.predictLoess(r,nd,{se:true}).fit.map(f).join()+" se "+m.predictLoess(r,nd,{se:true}).se.map(f).join():"",r.warnings.map(s=>s.slice(0,40)).join(";"))}}
seed(3);
const s20=gens.seq(20),y20=s20.map(v=>50+v+z());
show("w0 outlier",[...s20,100],[...y20,150],{weights:[...s20.map(()=>1),0]},[10.5,60]);
show("w0 outlier1000",[...s20,1000],[...y20,150],{weights:[...s20.map(()=>1),0]},[10.5,60]);
show("noW",s20,y20,{});
show("sym gross",s20,y20.map((v,i)=>i===7?1e8:v),{family:"symmetric"},[7.5,8.5]);
show("sym gross s.3",s20,y20.map((v,i)=>i===7?1e8:v),{family:"symmetric",span:.3},[7.5,8.5]);
show("sym 5 gross",s20,y20.map((v,i)=>i>5&&i<11?1e4:v),{family:"symmetric",span:.5},[7.5,8.5]);
show("n2",[1,2],[3,5],{},[1.5]);show("n3",[1,2,4],[3,5,4],{},[1.5]);show("n3 s2",[1,2,4],[3,5,4],{span:2},[1.5]);
show("n4 d1",[1,2,4,5],[3,5,4,6],{degree:1},[1.5]);
show("two lev",[0,0,0,1,1,1],[1,2,3,4,5,6],{},[.5]);
show("two lev n12 s.5",[0,0,0,0,0,0,1,1,1,1,1,1],[1,2,3,4,5,6,7,8,9,10,11,12],{span:.5},[.5]);
show("two lev 8:4",[0,0,0,0,0,0,0,0,1,1,1,1],[1,2,3,4,5,6,7,8,9,10,11,12],{span:.5},[.5]);
show("1e200",s20.map(v=>v*1e200),y20,{},[7.5e200]);show("1e-200",s20.map(v=>v*1e-200),y20,{},[7.5e-200]);
show("const",[3,3,3,3],[1,2,3,4],{},[3]);
show("direct extrap",s20,y20,{surface:"direct"},[-5,40,1000,1e14]);
