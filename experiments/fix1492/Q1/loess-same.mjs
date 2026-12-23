// Bits against another build: OLD=<bundle> LIB=<bundle> node loess-same.mjs
const A = await import(process.env.OLD), B = await import(process.env.LIB);
let s = 5; const U = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
for (const p of [1, 2, 3]) for (const few of [false, true]) { let n = 0, same = 0;
  for (let k = 0; k < 150; k++) { const X = Array.from({ length: 40 }, () => Array.from({ length: p }, () => (few ? Math.floor(U() * 5) : U() * 10))), y = X.map((r) => r.reduce((a, v) => a + Math.sin(v), 0) + U());
    const o = { degree: k % 3, span: [0.4, 0.75, 1.2][k % 5 % 3], family: k % 4 ? "gaussian" : "symmetric" }; if (p > 1 && !few) o.span = 0.75;
    const f = (L) => JSON.stringify(L.loess(p === 1 ? X.map((r) => r[0]) : X, y, o)); n++; if (f(A) === f(B)) same++; }
  console.log(`predictors ${p}, ${few ? "5 values" : "continuous"}: ${same} of ${n} the same`); }
