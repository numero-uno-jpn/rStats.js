import {N,O,tr} from './h.mjs';
const A={ai:[18,24,52,20,238,168,198],bi:[123,0,1,3,25,25,58],ci:[14,8,48,15,62,21,18],di:[52,42,180,32,168,126,67]},ax=[-1.9563654899211458,-0.6921268207301028,-0.3248335350756366,0.7114414513910756,-1.3249730416156704,-1.323643217946253,0.28931096422680264];
const B={ai:[6,130,225,224,260,143,22,107],bi:[64,1,39,22,16,40,12,58],ci:[13,24,55,9,28,19,41,44],di:[41,93,206,26,116,85,237,188]},bx=[-0.8439428763638308,-0.8508957730159362,0.9231045982812798,-0.29282411496521965,-1.2024290137628093,-0.31150688096768897,-1.124397502270367,-0.29938502675448947];
const C={ai:[1,2,26,1,4,3],bi:[69,38,15,11,65,68],ci:[0,4,0,0,1,0],di:[43,61,35,41,61,19]};
const D={ai:[2,9,0,5,8,6,1,5,1],bi:[34,53,44,66,10,41,46,69,19],ci:[1,0,2,2,0,0,0,0,0],di:[40,65,75,32,63,22,69,11,12]},dx=[1.2852421629741024,-0.18248339722155527,-1.4130378226732396,0.81865653083956,2.0057460244359273,0.522060666304543,0.47139629819852247,1.213412349150556,-2.257519999272358];
const s=f=>typeof f==='string'?f:JSON.stringify({b:f.beta.map(z=>+z.toPrecision(7)),se:f.se.map(z=>+z.toPrecision(5)),tau2:f.tau2,ll:f['fit.stats'].ll,p:f.pval.at(-1)});
for(const [n,d,x] of [['A',A,ax],['B',B,bx],['D',D,dx]])for(const [o,u] of [[0,1],[1,1],[10,1],[2000,1],[50,1e4],[0,1e-5]])for(const l of [N,O])console.log(n,o,u,l===N?'new':'old',s(tr(()=>l.rmaGlmm({measure:'OR',model:'CM.EL',...d,mods:x.map(z=>(z+o)*u)}))));
for(const m of ['CM.EL','UM.FS','CM.AL','UM.RS'])console.log('A',m,s(tr(()=>N.rmaGlmm({measure:'OR',model:m,...A,mods:ax}))));
for(const l of [N,O]){const f=tr(()=>l.rmaGlmm({measure:'OR',model:'CM.EL',...C}));console.log('C',s(f));
 // swap groups (OR -> 1/OR): ll must be the same
 console.log('C groups swapped',s(tr(()=>l.rmaGlmm({measure:'OR',model:'CM.EL',ai:C.ci,bi:C.di,ci:C.ai,di:C.bi}))));}
const S={ai:[3,1,0,0,0,1],bi:[31,43,22,17,43,64],ci:[0,0,1,0,2,0],di:[23,68,11,55,45,14]};const S2={ai:[0,1,0,0,0,0,0,1,1,6],bi:[49,75,37,44,80,44,43,31,68,61],ci:[2,0,3,0,0,0,2,0,0,3],di:[59,11,51,33,43,22,61,27,27,65]};
for(const d of [S,S2])for(const l of [N,O])console.log('S',s(tr(()=>l.rmaGlmm({measure:'OR',model:'CM.EL',...d}))));
