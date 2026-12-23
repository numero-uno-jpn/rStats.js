// Block J5, htest2 H2-1 and H2-2: coverage of nominal 90% intervals of Glass's delta (group 1's SD) from its definition,
// for candidate degrees of freedom and scales. node 03-glass-coverage.mjs <bundle of src/index.ts>
const N = await import(process.argv[2]);
N.setSeed(11);
const rnorm = (n, m = 0, s = 1) => N.rnorm(n, { mean: m, sd: s });
const mean = (x) => x.reduce((a, b) => a + b, 0) / x.length, sd = (x) => { const m = mean(x); return Math.sqrt(x.reduce((a, b) => a + (b - m) ** 2, 0) / (x.length - 1)); };
const B = 1500;
console.log("two samples: coverage with scale sqrt(1/nG + r^2/nO), nct with df nG-1 | n1+n2-2; goulet quantiles with df nG-1");
for (const [n1, n2] of [[8, 8], [30, 30], [10, 40]]) for (const ratio of [0.5, 1, 2]) for (const delta of [0.3, 1, 2]) {
  const c = [0, 0, 0];
  for (let b = 0; b < B; b++) {
    const x = rnorm(n1, delta, 1), y = rnorm(n2, 0, ratio), s = sd(x), d = (mean(x) - mean(y)) / s, h = Math.sqrt(1 / n1 + (sd(y) / s) ** 2 / n2);
    [n1 - 1, n1 + n2 - 2].forEach((df, k) => { if (N.pt(d / h, df, { ncp: delta / h }) >= 0.05 && N.pt(d / h, df, { ncp: delta / h }) <= 0.95) c[k]++; });
    const g = d; if (N.qt(0.05, n1 - 1, { ncp: g / h }) * h <= delta && delta <= N.qt(0.95, n1 - 1, { ncp: g / h }) * h) c[2]++;
  }
  console.log(n1, n2, "sd2/sd1", ratio, "delta", delta, c.map((v) => (v / B).toFixed(3)).join(" "));
}
console.log("paired: scale sdif/(s1 sqrt n), nct df n-1; goulet quantiles df n-1 | 2n-2");
for (const n of [8, 30]) for (const [rho, s2] of [[0.9, 1], [0, 1], [0.5, 2], [0.5, 0.5]]) for (const delta of [0.3, 1, 2]) {
  const c = [0, 0, 0];
  for (let b = 0; b < B; b++) {
    const u = rnorm(n), v = rnorm(n), x = u.map((a) => a + delta), y = u.map((a, i) => s2 * (rho * a + Math.sqrt(1 - rho * rho) * v[i]));
    const s = sd(x), d = (mean(x) - mean(y)) / s, h = sd(x.map((a, i) => a - y[i])) / s / Math.sqrt(n);
    const p = N.pt(d / h, n - 1, { ncp: delta / h }); if (p >= 0.05 && p <= 0.95) c[0]++;
    [n - 1, 2 * n - 2].forEach((df, k) => { if (N.qt(0.05, df, { ncp: d / h }) * h <= delta && delta <= N.qt(0.95, df, { ncp: d / h }) * h) c[k + 1]++; });
  }
  console.log(n, "rho", rho, "sd2/sd1", s2, "delta", delta, c.map((v) => (v / B).toFixed(3)).join(" "));
}
