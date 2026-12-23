export function diff(a,b,tol=1e-6,path='',out=[],skip=/iter|dataUsage|warnings|state|Info|Inputs|Frame|Data$|varUnits/i){
 if(skip.test(path.split('.').pop()))return out;
 if(typeof a==='number'&&typeof b==='number'){ if(Object.is(a,b)||a===b||(Number.isNaN(a)&&Number.isNaN(b)))return out; const d=Math.abs(a-b)/Math.max(1e-3,Math.abs(a),Math.abs(b)); if(!(d<=tol))out.push([path,a,b]);return out}
 if(a&&b&&typeof a==='object'&&typeof b==='object'){ const ks=new Set([...Object.keys(a),...Object.keys(b)]); for(const k of ks){ if(!(k in a)||!(k in b)){ if(!skip.test(k)&&!Array.isArray(a)) out.push([path+'.'+k,k in a?'A only':'', k in b?'B only':'']); else if(Array.isArray(a)) out.push([path+'.'+k,a[k],b[k]]); continue} diff(a[k],b[k],tol,path+'.'+k,out,skip)} return out}
 if(a!==b&&typeof a!=='function')out.push([path,a,b]);return out}
