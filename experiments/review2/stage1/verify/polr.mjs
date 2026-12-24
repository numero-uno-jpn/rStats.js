import * as m from "../../stage1/lib/rstats.mjs";
const d={y:[..."abacbacbcacb"],x:[1,2,3,4,5,6,7,8,9,10,11,12],o:[.5,-.2,.9,.1,-.7,.3,.8,-.4,.2,.6,-.9,0]};
for(const f of ["y ~ x","y ~ x + offset(o)","y ~ offset(o) + x","y ~ x + offset(2*o)"]){const p=m.polr(f,d),c=m.clm(f,d);console.log(f,JSON.stringify(p.coefficients),JSON.stringify(c.beta),p.warnings)}
