import {N,O,rng,norm,diff,T,data} from './h.mjs';
const J=x=>JSON.stringify(x);
const d1={id:[1,2],st:[10,12]};
for(const [nm,L] of [['old',O],['new',N]]){
for(const type of ['tdc','cumtdc','event','cumevent'])for(const b of ['',null]){const w=T(()=>L.tmerge(L.tmerge(d1,d1,{id:'id',tstop:'st'}),{id:[1,1,2],t:[3,6,5],v:[2,b,1]},{id:'id',ops:{v:{type,time:'t',value:'v'}}}));console.log(nm,'tmerge',type,J(b),w.error??J([w.id,w.tstart,w.tstop,w.v]))}
for(const b of ['',null]){const s={t:[5,6,8,9],a:[0,0,1,1],s:[1,1,0,1],x:[1,2,3,4]};for(const k of ['t','a','s']){const q={...s,[k]:s[k].slice()};q[k][1]=b;const w=T(()=>L.survSplit('Surv(a,t,s)~.',q,{cut:[3]}));console.log(nm,'survSplit',k,J(b),w.error??J([w.a,w.t,w.s,w.x]))}}
}
// effect on a time-dependent Cox model
const r=rng(5);const n=80;const base={id:[],st:[],dead:[]},lab={id:[],day:[],bili:[]};for(let i=1;i<=n;i++){base.id.push(i);base.st.push(20+Math.floor(r()*80));base.dead.push(r()<.6?1:0);for(const t of [0,10,25,40]){lab.id.push(i);lab.day.push(t);lab.bili.push(Math.round((2+2*r()+t/20*(base.dead.at(-1)))*10)/10)}}
const at=[7,33,58,90,121,160,201,250];const run=b=>{const l={...lab,bili:lab.bili.map((v,i)=>at.includes(i)?b:v)};let a=N.tmerge(base,base,{id:'id',tstop:'st',ops:{ev:{type:'event',time:'st',value:'dead'}}});a=N.tmerge(a,l,{id:'id',ops:{bili:{type:'tdc',time:'day',value:'bili'}}});const m=N.coxph('Surv(tstart,tstop,ev)~bili',a);return [m.n,m.coefficients[0],m.se[0]]};console.log('blank',run(''),'null',run(null));
{const d=data(rng(8),60);const m=N.coxph('Surv(time,status)~x+z',d);for(const b of ['',null])console.log('newdata',J(b),J(T(()=>N.survfit(m,{newdata:{x:[1,b],z:[0,1]}}).surv?.map(v=>v[20]))));const s=N.survreg('Surv(time,status)~x+z',d);for(const b of ['',null])console.log('survregPredict',J(b),J(T(()=>N.survregPredict(s,{newdata:{x:[1,b],z:[0,1]}}))))}
