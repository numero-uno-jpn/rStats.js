for(const k of ["released","q20"]){const L=await import("/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/lib/"+k+".mjs");L.setWarningHandler?.(()=>{});const d={x1:[8.2,8.9,8,6.6,10,7.2],y:[0.49,0.0045,1.7,0.2,0.034,0.66]},o={family:"Gamma",link:"inverse"};
try{console.log(k,L.glm("y ~ x1",d,o).deviance)}catch(e){console.log(k,"エラー",e.message)}
const m=d.y.reduce((a,b)=>a+b)/6;try{const f=L.glm("y ~ x1",d,{...o,start:[1/m,0]});console.log(k,"start つき",f.deviance,f.converged)}catch(e){console.log(k,"start つき エラー",e.message)}}
