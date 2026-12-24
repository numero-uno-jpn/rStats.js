import {L,run,rng,norm,J,S} from "./h.mjs";
const x=[1,2,3,4,5,6],y=[11.2,13.9,17.1,20.2,22.8,26.1],x2=[3,1,4,1,5,9];const b=[0,0,1,0,1,1];
for(const v of ["new","mid","old"]){const m=L[v];const f=m.lm(x,y),f2=m.lm(x.map((q,i)=>[q,x2[i]]),y),g=m.glm(x,b,{family:"binomial"}),fd=m.lm("y~x",{x,y}),gd=m.glm("b~x",{x,b},{family:"binomial"});
 const P=(n,q)=>console.log(v,n,S(run(q)));
 P("coef",()=>f.coefficients);
 P("lm ['']",()=>m.predict(f,[""]).fit);P("lm ['','']",()=>m.predict(f,["",""]).fit);P("lm [['']]",()=>m.predict(f,[[""]]).fit);P("lm2 [['','']]",()=>m.predict(f2,[["",""]]).fit);P("lm ci",()=>m.predict(f,[""],{interval:"confidence"}));
 P("lm [null]",()=>m.predict(f,[null]).fit);
 P("glm ['']",()=>m.glmPredict(g,{newdata:[""]}).fit);P("glm [['']]",()=>m.glmPredict(g,{newdata:[[""]]}).fit);
 P("glm formula {x:['']}",()=>m.glmPredict(gd,{newdata:{x:[""]}}).fit);P("band",()=>m.predictionBandData(f,[""]).layers);
 P("lm ['3']",()=>m.predict(f,["3"]).fit);P("lm ['3','4']",()=>m.predict(f,["3","4"]).fit);P("lm(strings)",()=>m.lm(x.map(String),y).coefficients);P("glm(strings)",()=>m.glm(x.map(String),y,{family:"gaussian"}).coefficients);
}
