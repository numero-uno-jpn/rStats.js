import * as m from "../stage1/lib/rstats.mjs";
const t=(k,f)=>{try{console.log(k,f())}catch(e){console.log(k,"ERR",e.message.slice(0,90))}};
t("rgamma(2,{shape,scale})",()=>m.rgamma(2,{shape:2,scale:3}));t("rgamma(2,2,{scale:3})",()=>m.rgamma(2,2,{scale:3}));
t("rnorm(2,'5')",()=>m.rnorm(2,{mean:"5"}));
for(const [n,...a] of [["rbinom",10,.5],["rpois",3],["rexp",2],["rbeta",2,3],["rt",5],["rchisq",3],["rf",2,5],["rweibull",2,1],["rlogis",0,1],["rcauchy",0,1],["rgeom",.3],["rhyper",5,5,3],["rlnorm",0,1],["runif",0,1],["rnbinom",3,.5],["rsignrank",10],["rwilcox",5,5],["rgamma",2,1],["rgamma",2]]){t(n+" object",()=>m[n]?.(2,{a:a[0],b:a[1]}));t(n+" string",()=>m[n]?.(2,...a.map(String)))}
