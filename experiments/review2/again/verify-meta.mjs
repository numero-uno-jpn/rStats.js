import * as m from "../stage1/lib/rstats.mjs";
const f=m.metaprop([10,20,30,25],[50,60,70,80]);console.log("fit",f["pval.random"]??f.pval?.random,"metainf",m.metainf(f,{pooled:"random"}).pval,"trimfill",m.trimfill(f).meta["pval.random"]);
const g=m.metamean([10,20,30],[5,6,7],[1,2,3],{nullEffect:6});console.log("metamean",g["pval.common"],m.metainf(g,{pooled:"common"}).pval);
const y=[.1,.5,-.2,.8,.3,.9],s=[.1,.2,.15,.25,.1,.3],r=m.metabin([10,12,8],[50,60,40],[5,9,7],[50,55,45],{sm:"or"});console.log("sm or",r.sm,r["TE.common"],"RD",m.metabin([10,12,8],[50,60,40],[5,9,7],[50,55,45],{sm:"RD"})["TE.common"]);
