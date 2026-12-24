import {N,O,t,both} from './h.mjs';
const x=[5.1,4.8,6.2,5.9,5.5,6.8,4.9,5.3],y=[5,5.2,6.1,5.5,5.7,6.1,5.2,5.6];
for(const k of Object.keys(N).filter(k=>/tost|equiv/i.test(k)))console.log(k);
for(const f of ['tTOST','wilcoxTOST','bootTTOST','rtost','ptte','rankTost'])if(N[f])both(f,L=>L.format(L[f](x,y,{epsilon:1,eqb:1})));
