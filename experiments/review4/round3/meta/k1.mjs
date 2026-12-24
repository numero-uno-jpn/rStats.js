const L={};for(const n of["new","mid","old"]){L[n]=await import(`../lib/${n}.mjs`);L[n].setWarningHandler?.(()=>{})}
console.log(Object.keys(L.new).filter(k=>/^meta|^rma|^cumul|^leave1|^influence|^trimfill|subgroup|^netm|regtest|^confintRma|^predictRma|^anovaRma/i.test(k)).join(" "));
const TE=[.1,.5,.9,.2,-.3,.6],se=[.2,.1,.3,.25,.2,.15];const f=L.new.metagen(TE,se,{methodTau:"REML"});console.log(f);console.log(L.new.metainf(f,{pooled:"random"}));
