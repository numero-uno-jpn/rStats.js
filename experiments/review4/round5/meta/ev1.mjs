import {N,M,O,rng,q} from "./h.mjs";import {eig,cor} from "./gen.mjs";
// F1
const J=5,B=[];{const u=rng(1);}
const lv=[],st=[],y=[],V=[];[.3,-.5,.8,.1,-.2,1.1,.4,-.7,.2,.6,-.9,.5,.3,-.1,.7,-.4,.9,-.3,.2,.1].forEach((v,i)=>{y.push(v);V.push(.05);lv.push("L"+i%5);st.push("s"+Math.floor(i/5));});
const o={random:"~ lv | st",struct:"UN",data:{lv,st},tau2:[.5,.5,.5,.5,.5],method:"ML"};
const show=(t,rho)=>{for(const[n,l]of Object.entries({N,M,O})){const f=q(()=>l.rmaMv(y,V,{...o,rho}));console.log(t,n,f.err??[f["fit.stats"].ML.ll.toFixed(5),JSON.stringify(f.rho.map(v=>+v.toFixed(5))),f.warnings.join()].join(" "));}};
const full=[.2139,.525,.2404,-.7396,-.2603,-.8004,-.1964,.5384,-.5036,-.4301];
console.log("min eig of completion",eig(cor(5,full)));
// search the completion making it PSD for pairs 0 and 8
let bst=[-9];for(let a=.19;a<.24;a+=.0005)for(let b=-.53;b<-.47;b+=.0005){const r=full.slice();r[0]=a;r[8]=b;const e=eig(cor(5,r))[0];if(e>bst[0])bst=[e,a,b];}console.log(bst);
const r1=full.slice();r1[0]=bst[1];r1[8]=bst[2];show("all ten",r1);const r2=full.slice();r2[0]=r2[8]=null;show("two free",r2);
const r3=[-0.181405,-0.591459,-0.128101,0.883223,0.250018,null,-0.611416,0.214677,null,0.34692];show("6 digits",r3);
let b3=[-9];for(let a=-.93;a<-.85;a+=.0005)for(let b=-.55;b<-.47;b+=.0005){const r=r3.slice();r[5]=a;r[8]=b;const e=eig(cor(5,r))[0];if(e>b3[0])b3=[e,a,b];}console.log(b3);const r4=r3.slice();r4[5]=b3[1];r4[8]=b3[2];show("6 digits all ten",r4);
