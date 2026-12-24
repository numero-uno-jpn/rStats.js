import * as N from '../lib/new.mjs'; import * as O from '../lib/old.mjs'; import {rd} from './lib.mjs'; import fs from 'fs';
let w=0,k0=0;for(const [n,c,k,p] of JSON.parse(fs.readFileSync('b.json'))){for(const exact of k===2?[undefined]:[true]){const a=N.pbirthday(n,{classes:c,coincident:k,exact});const o=O.pbirthday(n,{classes:c,coincident:k,exact});const d=rd(a,p);w=Math.max(w,d);if(d>1e-11&&k0++<20)console.log(n,c,k,a,p,o)}}
console.log('worst',w);
// q consistency
for(const [p,classes,coincident,exact] of [[.5,365,2],[1e-6,1e12,2],[.5,1e14,2],[.5,365,3,true],[1e-5,365,3,true],[1e-9,365,4,true],[.5,1e20,2],[.999,1e10,2],[.5,365,3],[.3,2,2],[.99,1e6,3]]){const q=N.qbirthday(p,{classes,coincident,exact});console.log(p,classes,coincident,exact,q,O.qbirthday(p,{classes,coincident,exact}),N.pbirthday(q-1,{classes,coincident,exact}),N.pbirthday(q,{classes,coincident,exact}));}
console.log(N.pbirthday(1e6,{classes:1.5e6}),N.pbirthday(1.5e6,{classes:1e6}),N.pbirthday(100002,{classes:1e30}),N.pbirthday(100000,{classes:1e30}),N.pbirthday(1e8,{classes:1e30}),5e15/1e30, N.pbirthday(3,{classes:1e6,coincident:3,exact:true}));
