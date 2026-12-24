const L={old:await import('../lib/old.mjs'),mid:await import('../lib/mid.mjs'),new:await import('../lib/new.mjs')};
// x1 = 1..10 at each of two doses; prediction between the doses, degree 2
for(const [a,b,at] of [[0.1,0.7,0.2],[0.2,1.7,0.5],[0.3,2,0.6],[1,3,1.5],[0.7,5,1]])for(const span of [.2,.3,.4]){const X=[],y=[];for(let i=1;i<=10;i++)for(const d of[a,b]){X.push([i,d]);y.push(20+i+3*d+((i*7+(d===a?0:3))%5-2)/5)}
 const r=[];for(const k in L){const f=L[k].loess(X,y,{span});r.push(k+' '+L[k].predictLoess(f,[[5,at],[5.5,at]]).fit?.map(v=>v.toPrecision(5)))}console.log('doses',a,b,'at',at,'span',span,r.join(' | '),'truth',(25+3*at).toFixed(1))}
// fitted value of a row of weight 0 at a dose of its own
{const X=[],y=[],w=[];for(let i=1;i<=10;i++){X.push([i,.2]);y.push(20+i+(i%3)/5);w.push(1)}for(let i=1;i<=10;i++){X.push([i,1.7]);y.push(25+i+(i%4)/5);w.push(1)}X.push([4.5,0.4]);y.push(24);w.push(0);for(const k in L)console.log('weight 0 row',k,L[k].loess(X,y,{span:.4,weights:w}).fitted.at(-1))}
// two neighbours: nearly equal weights
{const X=[],y=[];for(let i=1;i<=10;i++)for(const d of[0,1]){X.push([i,d]);y.push(20+i+3*d+((i*7+d*3)%5-2)/5)}for(const x of[5.499,5.45,5.4,5.3])console.log('two points',x,Object.keys(L).map(k=>k+' '+L[k].predictLoess(L[k].loess(X,y,{span:.15}),[[x,0.1]]).fit).join(' | '))}
