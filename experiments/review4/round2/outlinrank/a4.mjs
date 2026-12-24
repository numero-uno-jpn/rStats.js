import {L,run,rng,norm,J,S,strip} from "./h.mjs";
const m=L.new;const r=rng(9);
const eq=(n,a,b)=>{const x=S(a,1e6),y=S(b,1e6);console.log(n,x===y?"ok "+x.slice(0,90):"DIFF\n   "+x.slice(0,300)+"\n   "+y.slice(0,300))};
const edit=(d,e)=>{const o=Object.fromEntries(Object.entries(d).map(([k,a])=>[k,[...a]]));for(const [k,i,v] of e)o[k][i]=v;return o};
const rmr=(d,rows)=>Object.fromEntries(Object.entries(d).map(([k,a])=>[k,a.filter((_,i)=>!rows.includes(i))]));
const map=(d,k,f)=>({...d,[k]:d[k].map(f)});
// aovEz
{const d={id:[],A:[],B:[],y:[],G:[]};for(let i=0;i<10;i++)for(let a=1;a<=3;a++)for(let b=0;b<2;b++){d.id.push(i+1);d.A.push(a);d.B.push(b===0);d.G.push(i%2+1);d.y.push(+(norm(r)+a*.5).toFixed(2))}
 const o={id:"id",dv:"y",within:["A","B"],between:"G"};const f=(x)=>{const q=run(()=>m.aovEz(x,o));return typeof q==="string"?q:[q.anova,q.warnings]};
 for(const k of ["id","A","B","G","y"]) eq("aovEz "+k,f(edit(d,[[k,7,""]])),f(edit(d,[[k,7,null]])));
 const T=x=>x===1?"":"t"+x, U=x=>x===1?"A":"t"+x;
 for(const [k,t,u] of [["id",T,U],["A",T,U],["G",T,U],["B",x=>x?"":"z",x=>x?"A":"z"]]) {eq("aovEz lab "+k,f(map(d,k,t)),f(map(d,k,u)));}
 const z=m.aovEz(map(map(d,"A",T),"G",T),o),z2=m.aovEz(map(map(d,"A",U),"G",U),o);console.log(Object.keys(z));
 for(const sp of ["G","A","~A|G"]) eq("aovEz emm "+sp,run(()=>m.emmSummary(m.emmeans(z,sp)).data.emmean),run(()=>m.emmSummary(m.emmeans(z2,sp)).data.emmean));
 const tf={...d,A:Int32Array.from(d.A),id:Float64Array.from(d.id),y:Float32Array.from(d.y).map(x=>x)};eq("aovEz typed",f({...tf,y:Float64Array.from(d.y)}),f(d));
}
// naiveBayes
{const d={y:[],a:[],b:[],c:[],t:[]};for(let i=0;i<30;i++){d.y.push(i%3+1);d.a.push(+(norm(r)+i%3).toFixed(1));d.b.push(r()<.5);d.c.push(Math.floor(r()*4));d.t.push(["","k","l"][Math.floor(r()*3)])}
 for(const na of [undefined,"omit"]){const o=na?{naAction:na}:{};const f=x=>{const q=run(()=>m.naiveBayes("y~.",x,o));return typeof q==="string"?q:[q.levels,q.apriori,q.tables,m.naiveBayesPredict(q,{a:[1,"",2],b:[true,false,""],c:[1,2,3],t:["","k","l"]},{type:"raw"})]};
 eq("nb",f(edit(d,[["y",1,""],["a",2,""],["b",3,""],["c",4,""]])),f(edit(d,[["y",1,null],["a",2,null],["b",3,null],["c",4,null]])));
 const g=x=>{const {y,...p}=x;const q=run(()=>m.naiveBayes(p,y,o));return typeof q==="string"?q:[q.levels,q.apriori,q.tables]};
 eq("nb xy",g(edit(d,[["y",1,""],["a",2,""],["b",3,""],["c",4,""]])),g(edit(d,[["y",1,null],["a",2,null],["b",3,null],["c",4,null]])));}
 const q=m.naiveBayes("y~.",d);eq("nb pred all ''",m.naiveBayesPredict(q,{a:[""],b:[""],c:[""],t:["k"]},{type:"raw"}),m.naiveBayesPredict(q,{a:[null],b:[null],c:[null],t:["k"]},{type:"raw"}));
 eq("nb pred null t",m.naiveBayesPredict(q,{a:[1],b:[""],c:[2],t:[null]},{type:"raw"}),m.naiveBayesPredict(q,{a:[1],b:[null],c:[2],t:[null]},{type:"raw"}));
 const M=Array.from({length:30},(_,i)=>[d.a[i],d.c[i]]);const M2=M.map((r,i)=>i===3?["",r[1]]:r),M3=M.map((r,i)=>i===3?[null,r[1]]:r);
 eq("nb mat",strip(m.naiveBayes(M2,d.y)),strip(m.naiveBayes(M3,d.y)));
 eq("nb mat pred",m.naiveBayesPredict(m.naiveBayes(M,d.y),[["",1],[1,1]],{type:"raw"}),m.naiveBayesPredict(m.naiveBayes(M,d.y),[[null,1],[1,1]],{type:"raw"}));
 eq("nb mat pred all",m.naiveBayesPredict(m.naiveBayes(M,d.y),[["",""]],{type:"raw"}),m.naiveBayesPredict(m.naiveBayes(M,d.y),[[null,null]],{type:"raw"}));
}
// loglm
{const d={A:[],B:[],C:[],n:[]};for(let a=1;a<4;a++)for(const b of [true,false])for(const c of ["","y"]){d.A.push(a);d.B.push(b);d.C.push(c);d.n.push(5+Math.floor(r()*20))}
 const f=x=>{const q=run(()=>m.loglm("n~A+B+C",x));return typeof q==="string"?q:[q.deviance,q.df,q.pearson,q.param,q.levels]};
 eq("loglm miss",f(edit(d,[["A",1,""],["B",3,""],["n",5,""]])),f(edit(d,[["A",1,null],["B",3,null],["n",5,null]])));
 eq("loglm rm",f(edit(d,[["A",1,""],["B",3,""],["n",5,""]])),f(rmr(d,[1,3,5])));
 eq("loglm lab",f(d),f(map(d,"C",x=>x||"A")));eq("loglm typed",f({...d,A:Int8Array.from(d.A),n:Float64Array.from(d.n)}),f(d));}
// btm
{const d={p1:[],p2:[],w1:[],w2:[],h1:[],h2:[]};for(let a=1;a<5;a++)for(let b=a+1;b<5;b++){d.p1.push(a);d.p2.push(b);d.w1.push(1+Math.floor(r()*9));d.w2.push(1+Math.floor(r()*9));d.h1.push(r()<.5?1:0);d.h2.push(r()<.5?1:0)}
 const o={player1:"p1",player2:"p2",outcome:["w1","w2"],formula:"~ .. + home",contestCovariates:{home:["h1","h2"]}};
 const f=x=>{const q=run(()=>m.btm(x,o));return typeof q==="string"?q:[q.coefficients,q.coefNames,q.stdError,q.levels,q.deviance]};
 eq("btm",f(edit(d,[["p1",0,""],["w1",2,""]])),f(edit(d,[["p1",0,null],["w1",2,null]])));eq("btm rm",f(edit(d,[["p1",0,""],["w1",2,""]])),f(rmr(d,[0,2])));
 eq("btm h",f(edit(d,[["h1",0,""]])),f(rmr(d,[0])));eq("btm hnull",f(edit(d,[["h1",0,null]])),f(rmr(d,[0])));
 const s=map(map(d,"p1",x=>x===1?"":"p"+x),"p2",x=>"p"+x),s2=map(map(d,"p1",x=>x===1?"A":"p"+x),"p2",x=>"p"+x);
 eq("btm lab",f(s).slice(0,1),f(s2).slice(0,1));
 const p1b=map(d,"p1",x=>x===1?"":x);eq("btm typed",f({...d,p1:Int32Array.from(d.p1),w1:Float64Array.from(d.w1)}),f(d));
}
