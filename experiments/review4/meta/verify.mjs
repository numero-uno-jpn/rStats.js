// all report cases in one run: fnm exec --using=v24.19.0 -- node verify.mjs
import {N,O,tr} from './h.mjs';
for(const [nm,l] of [['NEW',N],['OLD',O]]){console.log('=====',nm);
 const F=(d,x)=>{const f=l.rmaGlmm({measure:'OR',model:'CM.EL',...d,...(x?{mods:x}:{})});return [f.beta,f.se,f.pval,f.tau2,f['fit.stats'].ll]};
 console.log('M1a',tr(()=>F({ai:[41,11,4,70,51,38],bi:[5,65,33,0,9,12],ci:[6,8,12,12,20,10],di:[18,17,69,41,34,48]})));
 const D={ai:[2,9,0,5,8,6,1,5,1],bi:[34,53,44,66,10,41,46,69,19],ci:[1,0,2,2,0,0,0,0,0],di:[40,65,75,32,63,22,69,11,12]},dx=[1.2852421629741024,-0.18248339722155527,-1.4130378226732396,0.81865653083956,2.0057460244359273,0.522060666304543,0.47139629819852247,1.213412349150556,-2.257519999272358];
 console.log('M1b x',tr(()=>F(D,dx)),'x+10',tr(()=>F(D,dx.map(z=>z+10))));
 const y=[.1,.5,.9,.2,.7,1.1,.4,.8],v=[.02,.05,.03,.04,.02,.06,.03,.05],x=[1,3,5,2,4,6,2,7];
 console.log('M2',l.predictRma(l.rma(y,v,{mods:x.map(q=>[q,1]),intercept:false}),{newmods:[[4,1]]}).pred,'truth',l.predictRma(l.rma(y,v,{mods:x}),{newmods:[4]}).pred);
 const m=l.metapropGlmm([3,3,3,5],[20,20,20,20]);console.log('M3',tr(()=>l.metacum(m).TE),tr(()=>l.metainf(m).TE));
 const g=[0,0,0,1,1,1,2,2,2],X=g.map(a=>[+(a==0),+(a==1),+(a==2)]);console.log('M4',l.predictRma(l.rma([.1,.2,.15,.8,.9,.7,1.5,1.4,1.6],g.map(()=>.02),{mods:X}),{newmods:[[1,0,0]]}).pred,'truth .15');
 const q=[.3,1.81,.3,.45],w=[.18,.55,.03,.46].map(s=>s*s);console.log('M5 rma',l.rma(q,w).tau2,'rmaMv',l.rmaMv(q,w,{random:'~1|id',data:{id:[1,2,3,4]}}).sigma2);
 console.log('M6',l.metagen([1.04,-.03,.18,.51,.16,.24,-.04,.45,.17,.57,-.23],[.66,.58,.24,.21,.32,.46,1.19,.14,.05,.41,.21],{methodTau:'ML'}).tau2,'truth .008873');
}
