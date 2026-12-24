// Seeded data (mulberry32, not the library's generator, so that the data are the same for every version)
export function rng(seed) { let a = seed >>> 0; const u = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; const n = () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u()); return { u, n }; }
export const round = (v, d = 0) => Math.round(v * 10 ** d) / 10 ** d;
const G = ["Vqa", "Vqb", "Vqc"];
// n rows: x integer 30..70 (kg), z one decimal about 10, g 3 levels, h 2 levels, s 8 subjects, w weights, y integer with ties
export function frame(seed, n = 48, more = {}) {
  const r = rng(seed), d = { Zqy: [], Zqx: [], Zqz: [], Zqg: [], Zqh: [], Zqs: [], Zqw: [], Zqf: [], Zqb: [], Zqc: [], Zqo: [], Zqn: [], Zqp: [], Zqt: [], Zqe: [], Zqk: [], Zqi: [] };
  const re = Array.from({ length: 8 }, () => r.n()), rs = Array.from({ length: 8 }, () => r.n());
  for (let i = 0; i < n; i++) {
    const gi = Math.floor(r.u() * 3), hi = r.u() < 0.5 ? 0 : 1, si = i % 8, x = round(50 + 9 * r.n()), z = round(10 + 3 * r.n(), 1), e = r.n(), xs = (x - 50) / 9, zs = (z - 10) / 3;
    const eta = 0.6 * xs - 0.4 * zs + 0.5 * gi + 0.4 * hi + 0.5 * re[si] + 0.25 * rs[si] * xs;
    d.Zqx.push(x); d.Zqz.push(z); d.Zqg.push(G[gi]); d.Zqh.push(["Vqd", "Vqc"][hi]); d.Zqs.push(`s${si + 1}`); d.Zqw.push(1 + Math.floor(r.u() * 3)); d.Zqf.push(round(r.n() * 0.3, 2));
    d.Zqy.push(round(60 + 6 * eta + 4 * e)); d.Zqb.push(r.u() < 1 / (1 + Math.exp(-eta + 0.4)) ? 1 : 0);
    { const mu = Math.exp(1.1 + 0.4 * eta); let k = 0, p = Math.exp(-mu), F = p; const u = r.u(); while (u > F && k < 60) { k++; p *= mu / k; F += p; } d.Zqc.push(k); }
    const lat = eta + Math.log(1 / (1 - r.u()) - 1) * -1; d.Zqo.push(lat < -0.2 ? 1 : lat < 1.2 ? 2 : 3); d.Zqn.push(["Vqa", "Vqb", "Vqc"][Math.floor(3 * r.u() * 0.6 + (xs > 0 ? 1.1 : 0.2)) % 3]);
    d.Zqp.push(Math.min(0.97, Math.max(0.03, round(1 / (1 + Math.exp(-0.5 * eta - 0.4 * e)), 2))));
    const T = Math.max(1, Math.round(30 * Math.exp(-0.4 * eta) * -Math.log(1 - r.u()))), Cn = Math.max(1, Math.round(80 * r.u())); d.Zqt.push(Math.min(T, Cn)); d.Zqe.push(T <= Cn ? 1 : 0); d.Zqk.push(`k${Math.floor(i / 4) + 1}`); d.Zqi.push(i % 6 + 1);
  }
  return { ...d, ...more };
}
export const pick = (d, k) => Object.fromEntries(k.map((c) => [c, d[c]]));
export const nd = { Zqx: [42, 50, 61], Zqz: [8.5, 10.2, 12.1], Zqg: ["Vqa", "Vqb", "Vqc"], Zqh: ["Vqc", "Vqd", "Vqc"], Zqs: ["s1", "s3", "s5"] };

// Splits a case: the slow functions (by name) go to a case of their own with few variants.
export const split = (c, slow) => {
  const keep = (want) => (m, D) => Object.fromEntries(Object.entries(c.run(m, D)).filter(([k]) => slow.test(k) === want));
  return [{ ...c, run: keep(false) }, { ...c, id: `${c.id}-slow`, run: keep(true), factors: [1000], origins: [45000], ties: undefined, names: c.names ? ["level2-clash", "spaces", "japanese"] : undefined, few: true }];
};
