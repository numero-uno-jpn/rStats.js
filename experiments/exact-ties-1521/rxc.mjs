// fisherTest of r x c tables against whole numbers: every table with the margins, the probabilities compared as integers.
// node experiments/exact-ties-1521/rxc.mjs <bundle> [seconds]
import { pathToFileURL } from "node:url";
const { fisherTest } = await import(pathToFileURL(process.argv[2]).href), end = Date.now() + 1000 * Number(process.argv[3] ?? 25);
const F = [1n]; for (let i = 1; i < 200; i++) F.push(F[i - 1] * BigInt(i));
const rnd = (n) => Math.floor(Math.random() * n);
let n = 0, worst = 0, at = "", ties = 0;
while (Date.now() < end) {
  const nr = 2 + rnd(2), nc = 3 + rnd(nr === 2 ? 3 : 1), top = nr === 2 ? 9 : 4, sym = Math.random() < 0.5;
  const t = Array.from({ length: nr }, () => Array.from({ length: nc }, () => (sym ? rnd(3) : rnd(top))));
  const R = t.map((r) => r.reduce((a, b) => a + b, 0)), C = t[0].map((_, j) => t.reduce((a, r) => a + r[j], 0));
  if (R.includes(0) || C.includes(0)) continue;
  const N = R.reduce((a, b) => a + b, 0), prod = (v) => v.reduce((a, c) => a * F[c], 1n), all = F[N], own = prod(t.flat());
  // 1/prod(x!) as an integer: N! / prod(x!)
  let total = 0n, sum = 0n;
  const col = (j, left, q) => {
    if (j === nc) { const w = all / q; total += w; if (q >= own) { sum += w; if (q === own) ties++; } return; }
    const cell = (i, rest, L, z) => {
      if (i === nr - 1) { if (rest <= L[i]) { const M = L.slice(); M[i] -= rest; if (j < nc - 1 || M.every((v) => v === 0)) col(j + 1, M, z * F[rest]); } return; }
      for (let x = 0; x <= Math.min(rest, L[i]); x++) { const M = L.slice(); M[i] -= x; cell(i + 1, rest - x, M, z * F[x]); }
    };
    cell(0, C[j], left, q);
  };
  col(0, R, 1n);
  const exact = Number((sum * 10n ** 30n) / total) / 1e30, p = fisherTest(t).pValue, d = Math.abs(p - exact) / exact;
  n++; if (d > worst) { worst = d; at = JSON.stringify(t) + ` ${p} ${exact}`; }
}
console.log(`${n} tables, ${ties} tables as likely as the observed one; largest relative difference ${worst.toExponential(2)} ${at}`);
