// C9/C10: pf against Paulson's cube-root approximation (error of the order of 1/min(df1, df2)), largest relative
// difference in the smaller tail over z in -6..6, by df1 = 10^i and df2 = 10^j. NEW=bundle node f.mjs
const N = await import(process.env.NEW);
const paulson = (d, m, n, lowerTail) => {
  const c = Math.cbrt(1 + d), e = Math.expm1(Math.log1p(d) / 3);
  return N.pnorm((e - (2 / (9 * n)) * c + 2 / (9 * m)) / Math.sqrt((2 / (9 * n)) * c * c + 2 / (9 * m)), { lowerTail });
};
const E = [12, 14, 16, 18, 19, 20, 22, 25, 30, 40, 100, 300];
console.log("df1\\df2", E.join("      "));
for (const i of E) {
  const row = [];
  for (const j of E) {
    const m = 10 ** i, n = 10 ** j, s = Math.sqrt(2 / m + 2 / n);
    let w = 0;
    for (let z = -6; z <= 6; z += 0.37) { const q = 1 + z * s, d = q - 1; w = Math.max(w, Math.abs(N.pf(q, m, n, { lowerTail: d < 0 }) / paulson(d, m, n, d < 0) - 1)); }
    row.push(w.toExponential(0));
  }
  console.log(`1e${i}`, row.join("  "));
}
