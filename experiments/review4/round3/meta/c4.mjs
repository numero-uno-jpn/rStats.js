const m=await import("../lib/new.mjs");const f=m.rma([.1,.5,.9,.2],[.1,.05,.2,.1],{method:"REML",mods:[[1],[2],[3],[5]]});console.log(f,m.confintRma(f),m.predictRma(f,{newmods:[[2]]}));
