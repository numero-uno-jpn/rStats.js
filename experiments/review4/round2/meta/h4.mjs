const L=await import('../lib/new.mjs');const f=L.rmaGlmm({measure:'OR',model:'CM.EL',ai:[1,0,2,0,1],n1i:[50,60,40,80,50],ci:[0,1,0,1,0],n2i:[50,60,40,80,50]});console.log('warnings',f.warnings);
