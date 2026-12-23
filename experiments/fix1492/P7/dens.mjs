// X3 sibling: the densities against the derivative of the limit, n / chisq_n: f(q) = dchisq(n / q, n) n / q^2
const N = await import(process.env.NEW);
let w = [0, 0]; const at = [];
for (let e = 14; e < 60; e++) for (const n of [3, 60, 1e4, 1e7]) for (const z of [-2, 0.3, 2]) { const m = 3 * 10 ** e, q = Math.exp(z * Math.sqrt(2 / n)); if (n > 1e-9 * m) continue; const l = N.dchisq(n / q, n) * n / q / q;
  [N.df(q, m, n), N.df(q, m, n, { ncp: 2.5 })].forEach((d, i) => { const r = Math.abs(d / l - 1), lim = 100 * n / m * (i ? n + 5 : n) + 1e-9; if (!(r < lim)) at.push([i, m, n, q, d, l]); if (e > 26) w[i] = Math.max(w[i], r); }); }
console.log("worst above 1e26:", w, "far:", at.length, at.slice(0, 6));
