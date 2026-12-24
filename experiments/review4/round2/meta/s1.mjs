// separation by moderators, residualSquares, collinear tables, CM.EL constants; metareg newmods; trimfill side; far-origin moderator SE
import * as N from '../lib/new.mjs';import * as M from '../lib/mid.mjs';import * as O from '../lib/old.mjs';
const T=(l,g)=>{for(const[n,L]of[['new',N],['mid',M],['old',O]]){try{console.log(l,n,JSON.stringify(g(L),(k,v)=>typeof v==='number'?+v.toPrecision(8):v))}catch(e){console.log(l,n,'E',e.message.slice(0,200))}}};
const d={ai:[4,8,3,4,7,14,9],n1i:[19,19,24,27,23,28,30],ci:[3,4,2,3,2,3,9],n2i:[21,18,28,20,25,28,31]};const yr=[1990,1995,1997,2001,2004,2010,2012];
for(const s of[0,1990,2001])T('glmm yr-'+s,L=>{const f=L.rmaGlmm({measure:'OR',model:'CM.EL',...d,mods:yr.map(y=>y-s)});return[f.beta,f.se,f.tau2,f['fit.stats'].ll,f['QE.Wld']]});
for(const m of['UM.FS','UM.RS','CM.AL'])for(const s of[0,2001])T(m+' yr-'+s,L=>{const f=L.rmaGlmm({measure:'OR',model:m,...d,mods:yr.map(y=>y-s)});return[f.beta,f.se,f.tau2]});
for(const s of[0,2001])T('glmm yr^2 -'+s,L=>{const f=L.rmaGlmm({measure:'OR',model:'CM.EL',...d,mods:yr.map(y=>[y-s,(y-s)**2])});return[f.beta,f.se,f.tau2,f['fit.stats'].ll,f.QM]});
const y=[.1,.5,-.3,.8,.4,1.1,.2],se=[.3,.2,.25,.33,.4,.27,.3],a=[1,2,3,5,7,8,9];
T('metareg',L=>{const f=L.metareg(L.metagen(y,se),a.map(x=>[x,2*x]));return[f.beta.rows,L.predictRma(f,{newmods:[[5,10],[1,2]]}).pred]});
const m=N.metagen([.1,.2,.3,.5,.9,1.4,1.2],[.1,.12,.2,.3,.45,.6,.5]);T('trimfill',L=>{const t=L.trimfill(L.metagen([.1,.2,.3,.5,.9,1.4,1.2],[.1,.12,.2,.3,.45,.6,.5]));return[t.side,t.k0,t.TE.slice(7),t.meta['TE.random']]});
T('trimfill left',L=>{const t=L.trimfill(L.metagen([.1,.2,.3,.5,.9,1.4,1.2],[.1,.12,.2,.3,.45,.6,.5]),{side:'left'});return[t.side,t.k0,t.TE.slice(7)]});
