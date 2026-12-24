import {N,O,M,js,t,u,z,short} from "./common.mjs";
const n=90; const x1=Array.from({length:n},z),g=x1.map((_,i)=>["","b","c"][i%3]),h=x1.map((_,i)=>["p","q"][i>>1&1]),id=x1.map((_,i)=>"s"+(i%10)),num=x1.map((_,i)=>[1,2,3][(i*7+(i>>2))%3]);
const eff={"":0,b:1,c:2}; const y=x1.map((v,i)=>v+eff[g[i]]+(h[i]==="q"?.5:0)+num[i]*.3+.1*z());
const bl=(a,k)=>a.map((v,i)=>i===k?"":v), nu=(a,k)=>a.map((v,i)=>i===k?null:v);
const relab=g.map(v=>v===""?"a":v);
const T=(lab,F,d,nd,ndref,Fr=F,dr=d)=>{for(const [nm,f] of [["lm",(m,F,d,nd)=>m.predict(m.lm("y ~ "+F,d),nd).fit],["lmer",(m,F,d,nd)=>m.lmerPredict(m.lmer("y ~ "+F+"+(1|id)",d),{newdata:{...nd,id:nd.x1.map(()=>"s1")}}).fit],["rq",(m,F,d,nd)=>m.rqPredict(m.rq("y ~ "+F,d),nd)]]){
 const a=js(t(()=>f(N,F,d,nd))),b=js(t(()=>f(N,Fr,dr,ndref)));console.log(a===b?"ok ":"DIFF",lab,nm,short(a),a===b?"":"ref "+short(b)+" mid "+short(js(t(()=>f(M,F,d,nd))))+" old "+short(js(t(()=>f(O,F,d,nd)))));}};
const d={x1,g,h,id,num,y},dr={...d,g:relab};
const nd={x1:[0,1,2],g:["","b",""],h:["p","q","p"],num:[1,2,3]},ndr={...nd,g:["a","b","a"]};
for(const F of ["x1+g","x1+factor(g)","x1+g*h","x1+interaction(g,h)"])T(F,F,d,nd,ndr,F,dr);
T("ifelse ''",'x1+ifelse(g == "", 1, 0)',d,nd,ndr,'x1+ifelse(g == "a", 1, 0)',dr);
T("I(g=='')",'x1+I(g == "")',d,nd,ndr,'x1+I(g == "a")',dr);
T("g!=''",'x1+(g != "b")',d,nd,ndr,'x1+(g != "b")',dr);
// g with no "" in the fit used in comparision
T("noblank ifelse",'x1+ifelse(g == "b", 1, 0)',dr,nd,{...nd,g:[null,"b",null]});
// fit data with "" as missing numeric
const db={...d,x1:bl(x1,4),num:bl(num,7)},dn={...d,x1:nu(x1,4),num:nu(num,7)};
T("fit blanks",'x1+factor(num)',db,{x1:[1,"",2],num:["",2,3]},{x1:[1,null,2],num:[null,2,3]},'x1+factor(num)',dn);
T("fit blanks all",'x1+factor(num)',db,{x1:["","",""],num:["","",""]},{x1:[null,null,null],num:[null,null,null]},'x1+factor(num)',dn);
T("fit blanks num all",'x1+factor(num)',db,{x1:[1,2,3],num:["","",""]},{x1:[1,2,3],num:[null,null,null]},'x1+factor(num)',dn);
T("num strings",'x1+g',{...d,g:num.map(String)},{x1:[1,2,3],g:["","1",3]},{x1:[1,2,3],g:[null,"1","3"]});
T("num strings",'x1+g',{...d,g:num.map(String)},{x1:[1,2,3],g:["",1,3]},{x1:[1,2,3],g:[null,"1","3"]});
T("num factor alone",'x1+factor(num)',d,{x1:[1],num:[""]},{x1:[1],num:[null]});
T("log",'log(abs(x1))+poly(x1,2)',d,{x1:["",1]},{x1:[null,1]});
T("log all",'log(abs(x1))+poly(x1,2)',d,{x1:[""]},{x1:[null]});
T("ns",'ns(x1,3)+scale(x1)',d,{x1:[""]},{x1:[null]});
T("logical",'x1+L',{...d,L:h.map(v=>v==="p")},{x1:[1,2],L:["",true]},{x1:[1,2],L:[null,true]});
T("logical all",'x1+L',{...d,L:h.map(v=>v==="p")},{x1:[1,2],L:["",""]},{x1:[1,2],L:[null,null]});
T("logical one",'x1+L',{...d,L:h.map(v=>v==="p")},{x1:[1],L:[""]},{x1:[1],L:[null]});
// name parts: variable 'g' and a level-key like "interaction(g.x, h)"
