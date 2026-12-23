// Kinds invented after the code was final (BLIND=<this file> for search.mjs)
const each = (draw) => (r, n) => Array.from({ length: n }, (_, i) => draw(r, i, n));
export default {
  // planned visits (weeks), each some days early or late, with drop-out
  "visits": each((r) => { const k = Math.floor(8 * Math.sqrt(r.u()) * r.u() * 1.2) % 8; return [0, 2, 4, 8, 12, 26, 52, 104][k] + (k ? Math.round(6 * (r.u() - 0.5)) / 7 : 0); }),
  // a detection limit: most values are the limit, the rest lognormal above it
  "detection limit": each((r) => (r.u() < 0.55 ? 0.05 : 0.05 + Math.exp(1.2 * r.z()))),
  // concentrations weighed out with 1 % error, on a logarithmic ladder
  "weighed ladder": each((r) => r.pick([0.1, 0.3, 1, 3, 10, 30]) * (1 + 0.01 * r.z())),
  // running sums of 0.1 (rounding of their own), some read twice
  "running sums": (r, n) => { const s = [0]; for (let i = 1; i < 25; i++) s.push(s[i - 1] + 0.1); return Array.from({ length: n }, () => { const i = Math.floor(25 * r.u()); return r.u() < 0.5 ? s[i] : i / 10; }); },
  // bursts: groups whose widths differ by factors of 10, close to each other
  "bursts": each((r) => { const k = r.pick([0, 1, 2, 3]); return k + 10 ** -(k + 1) * r.u(); }),
  "2, visits and a rare group": (r, n) => Array.from({ length: n }, () => [r.pick([0, 2, 4, 8, 12, 26]) + Math.round(6 * (r.u() - 0.5)) / 7, r.u() < 0.08 ? 5.3 : 2.3]),
};
