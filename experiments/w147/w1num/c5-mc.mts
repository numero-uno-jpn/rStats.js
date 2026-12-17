// a Monte Carlo check of P(-2 <= T <= 2) for the bivariate t (df 10, rho 0.5): xorshift + Box-Muller
let st = 88172645463325252n;
const rnd = () => { st ^= st << 13n; st &= 0xffffffffffffffffn; st ^= st >> 7n; st ^= st << 17n; st &= 0xffffffffffffffffn; return (Number(st >> 11n) + 0.5) / 2 ** 53; };
const norm = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(2 * Math.PI * rnd());
const N = 4e6, df = 10, rho = 0.5;
let hit = 0;
for (let i = 0; i < N; i++) {
  const z1 = norm(), z2 = rho * z1 + Math.sqrt(1 - rho * rho) * norm();
  let w = 0; for (let k = 0; k < df; k++) { const g = norm(); w += g * g; }
  const s = Math.sqrt(w / df);
  if (Math.abs(z1 / s) <= 2 && Math.abs(z2 / s) <= 2) hit++;
}
const p = hit / N;
console.log(p, "+-", Math.sqrt(p * (1 - p) / N));
