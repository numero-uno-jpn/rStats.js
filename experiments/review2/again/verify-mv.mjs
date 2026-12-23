import * as m from "../stage1/lib/rstats.mjs";
const X=[[1,2],[2,1],[1.5,2.5],[5,6],[6,5.5],[5.5,7],[3,3],[2,2]],g=["a","a","a","b","b","b","a","b"];
const p=m.lda(X,g,{CV:true,levels:{grouping:["z","a","b"]}}).posterior;console.log("M1",JSON.stringify(p).slice(0,300));
