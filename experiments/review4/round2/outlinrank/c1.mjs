import {L,run,rng,norm,J,S,strip} from "./h.mjs";
for(const v of ["new","mid","old"]){const m=L[v];
 console.log(v,"GH",[1,.1,1e-3,3,1/3,1e6].map(u=>S(run(()=>m.gamesHowellTest([1,2,4,5,5,5,7,9,8,6].map(z=>z*u),["a","a","a","b","b","b","c","c","c","c"]).pValue),120)));
 console.log(v,"GH2",S(run(()=>m.gamesHowellTest([1,2,5,5.5,7,9],["a","a","b","b","c","c"]).pValue)),S(run(()=>m.gamesHowellTest([1,2,5,5.5,7,9],["a","a","b","b","c","c"]).warnings)));
 console.log(v,"others",["tamhaneT2Test","dunnettT3Test","tukeyTest"].map(f=>m[f]?[1,.1,.3].map(u=>S(run(()=>m[f]([1,2,4,5,5,5,7,9,8,6].map(z=>z*u),["a","a","a","b","b","b","c","c","c","c"]).pValue),100)).join(" ; "):"no "+f));
 for(const o of [{},{eqb:.5,eqboundType:"SMD"},{smdCi:"nct"},{smdCi:"z"},{smdCi:"t"}])console.log(v,"tTOST",J(o),[1,.1,.3,1e-3,7].map(u=>S(run(()=>{const q=m.tTOST([1*u,2*u,4*u],[5*u,5*u,5*u,5*u],{...(o.eqb?{}:{eqb:3*u}),...o});return u===1&&!o.smdCi&&!o.eqb?q:(q.effsize??q.effSize??q.smd)}),u===1&&!o.eqb&&!o.smdCi?1100:200)));
}
