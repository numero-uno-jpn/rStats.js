import * as N from '../lib/new.mjs';import{gen}from'./gen.mjs';import{brute,loss}from'./lib.mjs';
for(const s of [3,28]){const g=gen(s);console.log(s,g.f,g.tau,JSON.stringify({x:g.x,z:g.z,y:g.y,w:g.w}));console.log(brute(g.X,g.y,g.w??g.y.map(()=>1),g.tau));const f=N.rq(g.f,{x:g.x,z:g.z,y:g.y},{tau:g.tau,...(g.w?{weights:g.w}:{})});console.log(f.coefficients,f.rho,f.residuals,f.warnings);
const f2=N.rq(g.f,{x:g.x0,z:g.z,y:g.y},{tau:g.tau,...(g.w?{weights:g.w}:{})});console.log(f2.coefficients,f2.rho)}
