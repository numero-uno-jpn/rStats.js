// X5: which smooths change against the build before (OLD), with outliers, offsets, ties and small spans
const N = await import(process.env.NEW), O = await import(process.env.OLD);
const X = Array.from({ length: 30 }, (_, i) => i);
for (const f of [.2, .5, 2 / 3]) for (const big of [1e3, 1e6, 1e9, 1e12]) { const Y = X.map((v, i) => Math.sin(v) + (i === 15 ? big : 0)); console.log(f, big, ...[N, O].map(L => Math.max(...L.lowess(X, Y, { f }).y.map(Math.abs)))); }
let s = 3; const u = () => (s = (s * 48271) % 2147483647) / 2147483647;
const st = {};
for (let t = 0; t < 40000; t++) {
  const n = 5 + Math.floor(40 * u()), f = [.1, .2, .3, .5, 2 / 3, 1][t % 6], off = [0, 1e3, 1e6][t % 3], o = [0, 0, 50, 1e6][t % 4];
  const x = Array.from({ length: n }, () => t % 5 ? 10 * u() : Math.floor(8 * u())), y = x.map((v, i) => off + (t % 7 ? Math.sin(v) + u() : Math.round(5 * u())) + (i === 3 ? o : 0));
  const a = N.lowess(x, y, { f }).y, b = O.lowess(x, y, { f }).y;
  const k = `span ${Math.max(2, Math.floor(f * n + 1e-5)) <= 4 ? "of 2 to 4 points" : "above"}`; st[k] ??= [0, 0]; st[k][0]++; if (a.some((v, i) => v !== b[i])) st[k][1]++;
}
console.log(st);
