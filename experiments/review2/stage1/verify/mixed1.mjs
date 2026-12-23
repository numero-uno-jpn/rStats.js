import * as m from "../../stage1/lib/rstats.mjs";
const d={y:[0.1557,0.0864,4.9191,2.1008,0.856,-0.1263,0.9951,-0.4028,3.7069,-0.111,0.8518,4.5594,-0.5847,-1.2282],x:[0.566,2.229,9.007,0.445,1.483,9.491,0.265,0.144,4.498,1.355,0.419,1.348,1.907,0.77],g:["g0","g1","g2","g3","g0","g1","g2","g3","g0","g1","g2","g3","g0","g1"]};
for(const o of [{},{start:[1]}]){const f=m.lmer("y~x+(0+x|g)",d,{REML:false,...o});console.log(JSON.stringify(o),"theta",f.theta,"sigma",f.sigma,"logLik",f.logLik,"beta",JSON.stringify(f.coefficients??f.fixef),f.warnings)}
