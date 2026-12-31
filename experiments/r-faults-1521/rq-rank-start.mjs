// Barrodale and Roberts (1973) with the quantile loss, from 0: the sign that the zero residuals off the basis are left with
export function br(X,y,tau,opt={}){
  const n=y.length,q=X[0].length,sg=y.map(v=>v>=0?1:-1),r=[...y];let basis=[];// {row, col}
  const cols=Array.from({length:q},(_,k)=>k);let A=X.map(w=>[...w]);// A: change of the fitted value per unit of each tableau column
  const kindOf=Array.from({length:q},(_,k)=>({param:k}));
  const inB=new Set();const tol=1e-9;
  const slope=(c,dir)=>{let s=0;for(let i=0;i<n;i++){if(inB.has(i))continue;const a=A[i][c]*dir;s+=a*(sg[i]>0?-tau:1-tau)}return s};
  const own=(c,dir)=>{const z=kindOf[c];return z.row===undefined?0:(dir>0?1-tau:tau)};// moving a basic row off zero: fitted up means residual negative
  const enter=(c,dir)=>{// line search
    let s=slope(c,dir)+own(c,dir);const ev=[];for(let i=0;i<n;i++){if(inB.has(i))continue;const a=A[i][c]*dir;if(Math.abs(a)<tol)continue;if(a*sg[i]>0)ev.push([Math.max(0,r[i]/a),i,Math.abs(a)])}
    ev.sort((u,v)=>Math.abs(u[0]-v[0])>1e-9*(1+Math.abs(u[0]))?u[0]-v[0]:(opt.tie==='big'?v[2]-u[2]||u[1]-v[1]:opt.tie==='small'?u[2]-v[2]||u[1]-v[1]:opt.tie==='last'?v[1]-u[1]:u[1]-v[1]));
    for(const [t,i,a] of ev){if(s+a>=-(opt.past?-tol:tol)){// row i becomes basic
        for(let h=0;h<n;h++){r[h]-=t*dir*A[h][c]}
        const z=kindOf[c],old=z.row;const piv=A[i][c];const Ai=[...A[i]];
        for(let h=0;h<n;h++){const f=A[h][c]/piv;for(let k=0;k<q;k++)if(k!==c)A[h][k]-=f*Ai[k];A[h][c]=f}
        inB.add(i);r[i]=0;if(old!==undefined){inB.delete(old);sg[old]=dir>0?-1:1}kindOf[c]={row:i};return true}
      s+=a;sg[i]=-sg[i]}
    return false};
  const pick=set=>{let best=tol,w;for(const c of (opt.rev?[...set].reverse():set))for(const d of (opt.neg?[-1,1]:[1,-1])){const m=opt.abs&&kindOf[c].row===undefined?Math.abs(slope(c,1)-slope(c,-1))/2*(slope(c,d)<0?1:-1):-(slope(c,d)+own(c,d));const v=opt.norm?m/Math.sqrt(A.reduce((s,z)=>s+z[c]**2,0)):m;if(v>best+(opt.ge?-1e-12:1e-12)){best=v;w=[c,d]}}return w};
  let left=[...cols];while(left.length){let w=opt.order?undefined:pick(left);if(!w){let c=left[0];w=[c,-(slope(c,1))>=-(slope(c,-1))?1:-1]}if(!enter(...w)){if(!enter(w[0],-w[1]))return}left=left.filter(c=>c!==w[0])}
  for(let it=0;it<500;it++){const w=pick(cols);if(!w)break;if(!enter(...w))return}
  return {sg,basis:[...inB]};
}
