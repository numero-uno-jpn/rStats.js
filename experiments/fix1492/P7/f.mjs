// X3: pf with a large df1 = m against its limit n / chisq_n, whose own error is about n (1 + |log p|) / m: the largest
// relative difference in the smaller tail, by decade of m and of m / n (100 random calls each)
const N = await import(process.env.NEW);
let s = 3; const U = () => (s = (s * 48271) % 2147483647) / 2147483647;
for (let e = 16; e <= 42; e += 2) {
  const row = [];
  for (const ratio of [8, 12, 14, 16, 18, 20, 24, 28]) {
    let w = 0;
    for (let i = 0; i < 100; i++) {
      const m = 10 ** (e + U()), n = m / 10 ** (ratio + U());
      if (n < .5 ) continue;
      const q = Math.exp((U() * 12 - 6) * Math.sqrt(2 / n)), lowerTail = q < 1;
      const a = N.pf(q, m, n, { lowerTail }), b = N.pchisq(n / q, n, { lowerTail: !lowerTail });
      if (b > 1e-300) w = Math.max(w, Math.abs(a / b - 1));
    }
    row.push(`m/n 1e${ratio}: ${w.toExponential(0)}`);
  }
  console.log(`1e${e}`, row.join("  "));
}
