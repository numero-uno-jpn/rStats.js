/*! rStats.js 1.49.2 | MIT License | includes code ported from SciPy, Boost.Math, statsmodels, LAPACK and others: see THIRD_PARTY_NOTICES.md at https://github.com/numero-uno-jpn/rStats.js */
function f(c){let n=new Map;return o=>{let e="";for(let r of o)e+=Object.is(r,-0)?"-0,":`${r},`;let t=n.get(e);return t===void 0&&n.set(e,t=c(o)),t}}export{f as a};
