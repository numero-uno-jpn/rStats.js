const R = await import(process.env.NEW);
let c={}; let odd=0;
for (const alternative of ["two.sided","one.sided"]) for (const strict of [false,true]) for (const u of ["p1","p2"]) for (const p of [0,1e-7,1e-5,1e-4,1e-3,.01,.1,.5,.9,.999,1-1e-5,1]) for (const n of [2,20,1e3,1e4,1e5,1e6,1e8]) for (const power of [.03,.2,.5,.8,.9,.999]) {
  const o={n,power,alternative,strict,[u]:null,[u==="p1"?"p2":"p1"]:p};
  let r; try { r=R.powerPropTest(o) } catch(e) { continue }
  const x=r[u]; const [lo,hi]=u==="p1"?[0,p]:[p,1];
  const at=v=>R.powerPropTest({n,p1:u==="p1"?v:p,p2:u==="p2"?v:p,alternative,strict}).power;
  const inside = x>=lo&&x<=hi;
  const exists = (at(lo)-power)*(at(hi)-power) <= 0;
  const key=`${inside?"in":"out"} ${exists?"exists":"none"} ${r.warnings.length?"warn":""} ${x>=0&&x<=1?"[0,1]":"beyond"}`;
  c[key]=(c[key]||0)+1;
  if ((exists&&!inside)||(!inside&&!r.warnings.length&&x>=0&&x<=1)) { if(odd++<5) console.log(u,o,x,at(x)) }
  if (!inside && x<=1 && x>=0 && !c.ex) {c.ex=1; console.log("EX",u,JSON.stringify(o),x)}
}
console.log(c);
