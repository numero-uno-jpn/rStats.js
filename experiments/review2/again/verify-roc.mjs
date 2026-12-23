import * as m from "../stage1/lib/rstats.mjs";
m.setSeed(1);const y=[0,0,0,0,1,1,1,1],a=[NaN,2,3,5,4,6,7,8],b=[2,NaN,5,4,3,7,6,8];
console.log("F1 formula",m.rocTest(m.roc("y ~ a",{y,a}),m.roc("y ~ b",{y,b})).estimate,"vectors",m.rocTest(m.roc(y,a),m.roc(y,b)).estimate);
const Y=[0,0,0,0,0,0,1,1,1,1,1,1],P=[1,2,3,5,7,9,4,6,8,10,11,12],Q=[2,1,5,3,9,6,7,4,10,8,12,11],o={method:"obuchowski"};
const A=m.roc(Y,P),B=m.roc(Y,Q),N=m.roc(Y,P.map(v=>-v));
for(const p of [[1,.8],[.2,0]])console.log("F2",p,"obuchowski",m.varRoc(A,{...o,partialAuc:p}).value,"bootstrap",m.varRoc(A,{method:"bootstrap",partialAuc:p}).value);
console.log("F3 delong",m.covRoc(B,A).value,m.covRoc(B,N).value,"obuchowski",m.covRoc(B,A,o).value,m.covRoc(B,N,o).value);
