// digamma, besselY/J and the quantile functions that search (random arguments): the build given first against 1.49.1.
const [a, b] = await Promise.all(process.argv.slice(2, 4).map((p) => import(p)));
let seed = 1;
const u = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const log = (lo, hi) => 10 ** (lo + u() * (hi - lo));
const p = () => (u() < 0.6 ? u() : u() < 0.5 ? log(-300, -2) : 1 - log(-15, -2));
const calls = {
  digamma: () => ["digamma", (u() - 0.7) * log(-1, 3)],
  besselY: () => ["besselY", log(-3, 2), u() * 5],
  besselYsmall: () => ["besselY", log(-150, 0), log(-20, 0)],
  qgamma: () => ["qgamma", p(), log(-6, 8), { lowerTail: u() < 0.5 }],
  qbeta: () => ["qbeta", p(), log(-5, 6), log(-5, 6), { lowerTail: u() < 0.5 }],
  qt: () => ["qt", p(), log(-3, 8)],
  qf: () => ["qf", p(), log(-6, 16), log(-6, 18), { lowerTail: u() < 0.5 }],
  qchisqNc: () => ["qchisq", p(), log(-3, 4), { ncp: log(-3, 4), lowerTail: u() < 0.5 }],
  qbetaNc: () => ["qbeta", p(), log(-2, 3), log(-2, 3), { ncp: log(-2, 2) }],
  qtNc: () => ["qt", p(), log(-1, 4), { ncp: (u() - 0.5) * 20 }],
  qfNc: () => ["qf", p(), log(-1, 3), log(-1, 3), { ncp: log(-2, 2) }],
};
const count = {}, diff = {};
for (const [name, make] of Object.entries(calls)) {
  const N = /Nc$/.test(name) ? 800 : 6000;
  for (let t = 0; t < N; t++) {
    const [fn, ...args] = make();
    const [x, y] = [a, b].map((m) => { try { return String(m[fn](...args)); } catch (e) { return String(e); } });
    count[name] = (count[name] ?? 0) + 1;
    if (x !== y) {
      diff[name] = (diff[name] ?? 0) + 1;
      if (diff[name] <= 3) console.log(name, JSON.stringify(args), "new", x, "base", y);
    }
  }
}
console.log(count, diff);
