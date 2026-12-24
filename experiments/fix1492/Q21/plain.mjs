// Mediator, treatment and predictor that are plain columns, beside random terms: now against before Q21 (and 1.49.1), as text.
// node plain.mjs <now> <before> <1.49.1>
setTimeout(() => process.exit(9), 100000).unref();
const [N, B, O] = await Promise.all(process.argv.slice(2, 5).map((f) => import(f)));
for (const l of [N, B, O]) l.setWarningHandler?.(() => {});
let s = 77; const u = () => (s = (s * 48271) % 2147483647) / 2147483647, pick = (a) => a[Math.floor(u() * a.length)];
const T = ["C", "pre", "I(C - M)", "I(M + C)", "I(C - X)", "I(X + C)", "log(P)", "sqrt(P)", "I(M^2)", "scale(M)", "log(M)", "poly(M, 2)", "M:C", "I(M * C)", "X:C", "I(X * C)", "G", "M:G", "X:G", "offset(C)", "offset(0.3 * M)", "offset(M * C)", "I(M/P)", "log(M/P)", "I(X * W)", "I(M * W)", "log(W)", "I(1/W)", "I(M - pre)", "I(M > 2)", "W", "K", "X:M"];
const tally = {}, shown = {}, t0 = Date.now();
while (Date.now() - t0 < 60000) {
  const n = 40, v = (f) => Array.from({ length: n }, (_, i) => f(i));
  const d = { X: v((i) => i % 2), C: v(() => 3 + 2 * u()), pre: v(() => 2 + u()), P: v(() => 0.5 + u()), W: v(() => 1 + 2 * u()), G: v(() => pick(["a", "b", "c"])), K: v(() => pick([1, 2, 3])) };
  d.M = v((i) => 1 + d.X[i] * 0.5 + 0.4 * d.C[i] + u()); d.Y = v((i) => d.M[i] * d.W[i] + d.X[i] + d.C[i] + u());
  const terms = () => Array.from({ length: Math.floor(4 * u()) }, () => " + " + pick(T)).join(""), cm = terms().replace(/M/g, "K"), cy = terms(), treat = pick(["X", "X", "pre", "K"]), o = { treat, mediator: "M" };
  const go = (name, f) => {
    const [a, b, c] = [N, B, O].map((L) => { L.setSeed(3); try { return JSON.stringify(f(L)); } catch (e) { return "E:" + e.message; } });
    const key = `${name}: ${a === b ? "as before" : a.startsWith("E") && b.startsWith("E") ? "another text" : a.startsWith("E") ? "NEW ERROR" : b.startsWith("E") ? "now answered" : "OTHER VALUES"}, ${a === c ? "= 1.49.1" : a.startsWith("E") ? "error" : "not 1.49.1"}`;
    tally[key] = (tally[key] ?? 0) + 1;
    if (a !== b && (shown[key] = (shown[key] ?? 0) + 1) <= 3) console.log(key, "|", treat, "|", cm, "|", cy, "\n  ", a.slice(0, 260), "\n  ", b.slice(0, 260));
  };
  go("sobel", (L) => L.sobelTest(L.lm(`M ~ ${treat}${cm}`, d), L.lm(`Y ~ ${treat} + M${cy}`, d), o));
  go("carlo", (L) => L.mediationMonteCarlo(L.lm(`M ~ ${treat}${cm}`, d), L.lm(`Y ~ ${treat} + M${cy}`, d), { ...o, nmc: 3 }));
  go("moderated", (L) => L.moderatedMediation(L.lm(`M ~ ${treat} * W${cm}`, d), L.lm(`Y ~ ${treat} * W + M * W${cy}`, d), d, { ...o, moderator: "W", nmc: 3 }));
  go("slopes", (L) => L.simSlopes(L.lm(`Y ~ M * W${cy}`, d), d, { pred: "M", modx: "W", johnsonNeyman: false }));
  go("jn", (L) => L.johnsonNeyman(L.lm(`Y ~ ${cy.slice(3) || "C"} + M * W`, d), d, { pred: "M", modx: "W" }));
  go("factor slopes", (L) => L.simSlopes(L.lm(`Y ~ factor(X) * W${cy}`, d), d, { pred: "factor(X)1", modx: "W", johnsonNeyman: false }));
}
console.log(tally);
