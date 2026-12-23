import * as N from '../lib/new.mjs';import * as M from '../lib/mid.mjs';import * as O from '../lib/old.mjs';
console.warn=()=>{};
let s=5;const U=()=>{s=(s*1103515245+12345)%2147483648;return s/2147483648};const R=k=>Math.floor(U()*k);const G=()=>Math.sqrt(-2*Math.log(U()+1e-12))*Math.cos(6.283185*U());
const T=(L,f)=>{try{return f(L)}catch(e){return 'E:'+e.message.slice(0,110)}};
const three=(lab,f)=>{const [a,b,c]=[N,M,O].map(L=>JSON.stringify(T(L,f)));console.log(lab,'\n  N',a?.slice(0,300),b===a?'':'\n  M '+b?.slice(0,300),c===a?'':'\n  O '+c?.slice(0,300))};
// ckmeans BIC with 0
{let bad=0;for(let r=0;r<400;r++){const x=Array.from({length:12},()=>U()<.5?R(15):G()*5),w=x.map(()=>U()<.35?0:(r%2?1+R(3):2));const px=x.filter((_,i)=>w[i]>0),pw=w.filter(v=>v>0);if(new Set(px).size<3)continue;for(const estimateK of ['BIC','BIC 3.4.12']){const a=N.ckmeans(x,[1,6],{y:w,estimateK}),b=N.ckmeans(px,[1,6],{y:pw,estimateK});if(a.bic.length!==b.bic.length||a.bic.some((v,i)=>!(Math.abs(v.bic-b.bic[i].bic)<1e-8*(1+Math.abs(v.bic)))&&!(v.bic===b.bic[i].bic))){if(bad++<2)console.log('bic',estimateK,JSON.stringify({x,w}),JSON.stringify(a.bic),JSON.stringify(b.bic),a.warnings,b.warnings)}}}console.log('ckm bic bad',bad)}
// naive bayes: posterior from logs
{let bad=0;for(let r=0;r<300;r++){const n=20,g=Array.from({length:n},(_,i)=>i%2?'a':'b'),p=1+R(3),u=10**(R(13)-6);const cols={};for(let j=0;j<p;j++)cols['x'+j]=g.map(v=>u*(G()+(v=='a'?U()*3:0)));const fit=N.naiveBayes({...cols},g);const nd={};for(let j=0;j<p;j++)nd['x'+j]=[u*(U()*90-45),u*G()];
 const post=N.naiveBayesPredict(fit,nd,{type:'raw'});const pr=(post);if(r==0)console.log(JSON.stringify(post));
 const lev=['a','b'];const L=[0,1].map(i=>lev.map(l=>{let q=Math.log(.5);for(let j=0;j<p;j++){const v=cols['x'+j].filter((_,k)=>g[k]==l),m=v.reduce((a,b)=>a+b)/v.length,sd=Math.sqrt(v.reduce((a,b)=>a+(b-m)**2,0)/(v.length-1));q+=-.5*((nd['x'+j][i]-m)/sd)**2-Math.log(sd)}return q}));
 for(const i of [0,1]){const t=1/(1+Math.exp(L[i][1]-L[i][0]));const v=pr.a?pr.a[i]:pr[i]?.[0]??NaN;if(!(Math.abs(v-t)<1e-7*Math.max(1e-3,1))){if(bad++<3)console.log('nb',v,t,u,JSON.stringify(nd),JSON.stringify(pr))}}}console.log('nb bad',bad)}
three('nb blanks',L=>{const d={y:['a','a','b','b','a','b'],x:[1,2,5,6,'',7]};const f=L.naiveBayes('y~x',d);return [f.tables??f,L.naiveBayesPredict(f,{x:[1,'',null]},{type:'raw'})]});
three('nb bool blank',L=>{const f=L.naiveBayes({x:[true,false,'',true,false,true],z:['p','q','','p','q','q']},['a','a','b','b','a','b']);return f.tables});
// MDS
{const P=Array.from({length:9},()=>[G(),G(),G()]);const nrm=v=>Math.sqrt(v.reduce((a,b)=>a+b*b,0));const co=P.map((a)=>P.map((b)=>1-a.reduce((s,v,i)=>s+v*b[i],0)/nrm(a)/nrm(b)));const ex=co.map((r,i)=>r.map((v,j)=>i==j?0:(co[Math.max(i,j)][Math.min(i,j)])));console.log('asym',co.some((r,i)=>r.some((v,j)=>v!==co[j][i])),'diag',Math.max(...co.map((r,i)=>Math.abs(r[i]))));
for(const f of ['sammon','isoMDS'])for(const [n,d] of [['raw',co],['exact',ex],['obj raw',{values:co,rows:null,cols:null}],['obj exact',{values:ex,rows:null,cols:null}]])three(f+' '+n,L=>{const r=L[f](d);return [r.stress,(r.points.values??r.points)[0]]})
const bad=ex.map(r=>[...r]);bad[0][1]+=1e-6;three('asym1e-6',L=>L.isoMDS(bad).stress);
const na=ex.map(r=>[...r]);na[0][2]=na[2][0]=NaN;three('iso NaN',L=>L.isoMDS(na,{y:P.map(p=>p.slice(0,2))}).stress);const na2=ex.map(r=>[...r]);na2[0][2]=NaN;three('iso NaN onesided',L=>L.isoMDS(na2,{y:P.map(p=>p.slice(0,2))}).stress);three('sammon diag NaN',L=>{const q=ex.map(r=>[...r]);q[0][0]=NaN;return L.sammon(q).stress});three('sammon small u',L=>L.sammon(ex.map(r=>r.map(v=>v*1e-12))).stress)}
