import {N,O} from './h.mjs';
// small studies have LARGE effects: excess on the right, gap on the left
const te=[.10,.15,.20,.12,.45,.60,.80,1.0],se=[.05,.06,.08,.07,.2,.25,.35,.4];
for(const [n,L] of [['new',N],['old',O]]) for(const o of [{},{side:'left'},{side:'right'}]){const m=L.metagen(te,se);const q=L.trimfill(m,o);console.log(n,JSON.stringify(o),'side',q.side,'k0',q.k0,'filled TE',q.TE.filter((_,i)=>q.filled[i]).map(v=>v.toFixed(3)).join(' '),'common',m['TE.common'].toFixed(4),'->',q.meta['TE.common'].toFixed(4));if(!o.side)console.log(L.format(q).split('\n').slice(0,3).join(' | '))}
