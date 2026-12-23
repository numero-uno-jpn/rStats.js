import {N,O,t,both,rng} from './h.mjs';
const F=(n,g,op={})=>both(n,L=>L.format(g(L),op));
F('netmeta',L=>L.netmeta([0.3,0.5,0.2,0.4],[0.1,0.2,0.15,0.2],["A","A","B","A"],["B","C","C","B"],["s1","s2","s3","s4"],{sm:'OR'}));
const m=L=>L.metainc([4,1,3,9,12],[120,20,100,90,100],[8,1,9,5,6],[130,22,99,100,110],{sm:'IRR'});
F('inf',L=>L.metainf(m(L)));F('cum',L=>L.metacum(m(L)));F('tf',L=>L.trimfill(m(L)));
F('sub',L=>L.metagen([.1,.2,.5,.4],[.1,.2,.2,.1],{sm:'OR',subgroup:['a','a','b','b']}));
F('metabias',L=>L.metabias(L.metagen([.1,.2,.5,.4,.3,.6,.2,.1,.5,.9,.3],[.1,.2,.2,.1,.15,.3,.25,.12,.22,.4,.18])));
F('regtest',L=>L.regtest(L.rma([.1,.2,.5,.4,.3],[.1,.2,.2,.1,.15])));
