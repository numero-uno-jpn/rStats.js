import {N,M,O,rng,nrm,T} from './c.mjs';
const x=[55,51,55,56,50,53,57,55,57,54,56,58,52,51,52,54,52,53,53,58,52,51,54,51,57,54,52,53,55,52],y=[59,53,59,59,54,56,62,59,60,57,60,61,55,55,57,58,56,57,56,60,56,54,56,54,62,57,54,55,57,55];
for(const L of [N,M,O]){const a=L.mcreg(x,y,{methodReg:"PBequi"});console.log(JSON.stringify([a.slope,a.intercept,a.warnings]))}
const r=rng(4);const R={};for(let i=0;i<1500;i++){const m=["PBequi","TS","PaBa"][i%3],n=[15,30,60][Math.floor(r()*3)],hi=[8,30][Math.floor(r()*2)];const X=[],Y=[];for(let j=0;j<n;j++){const v=50+hi*r();X.push(Math.round(v+.5*nrm(r)));Y.push(Math.round(v+3+.8*nrm(r)))}
 const k=m+" n"+n+" range"+hi;R[k]??={sets:0,infNew:0,infOld:0,infMid:0,slopeDiffers:0};R[k].sets++;const q=[N,O,M].map(L=>T(()=>L.mcreg(X,Y,{methodReg:m})));const inf=a=>a.err||![...a.slope.confInt,...a.intercept.confInt].every(Number.isFinite);R[k].infNew+=!!inf(q[0]);R[k].infOld+=!!inf(q[1]);R[k].infMid+=!!inf(q[2]);R[k].slopeDiffers+=!q[0].err&&!q[1].err&&Math.abs(q[0].slope.confInt[0]-q[1].slope.confInt[0])>1e-9}
console.table(R);
