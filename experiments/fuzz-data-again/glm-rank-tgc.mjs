import { readFileSync } from "node:fs";const T=process.env.T;const R=new Map(readFileSync(`${T}/tg.out`,"utf8").trim().split("\n").map(l=>l.trim().split(/\s+/).map(Number)).map(a=>[a[0],a.slice(1)]));
const S={};for(const {k,sep,link,o} of JSON.parse(readFileSync(`${T}/tg.json`))){const r=R.get(k);if(!r)continue;const key=(sep?"separated ":"x3=x2-x1 ")+link;const s=S[key]??={n:0,df_1521:0,df_new:0,anova_1521:0,anova_new:0,devWorse:0,devLower:0,changed:0};s.n++;
if(typeof o.a==="string"||typeof o.b==="string"){s.err=(s.err??0)+1;continue}
if(o.a[1]!==r[1])s.df_1521++;if(o.b[1]!==r[1])s.df_new++;const df=(q)=>q.slice(4).map(v=>v??0).join();if(df(o.a)!==df(r))s.anova_1521++;if(df(o.b)!==df(r)){s.anova_new++;if((s.ex??=[]).length<3)s.ex.push([k,r.join(" "),o.b.join(" ")])}if(o.b[2]>r[2]+1e-5*(1+r[2]))s.devWorse++;if(o.b[2]<r[2]-1e-5*(1+r[2]))s.devLower++;if(JSON.stringify(o.a)!==JSON.stringify(o.b))s.changed++}
for(const [k,s] of Object.entries(S))console.log(k,JSON.stringify(s));
