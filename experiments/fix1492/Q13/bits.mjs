// Ordinary models: the causal functions against 1.49.1, bit for bit; and the time of a large one. node bits.mjs <now> <1.49.1>
setTimeout(() => process.exit(9), 80000).unref();
const N = await import(process.argv[2]), O = await import(process.argv[3]);
let s = 5; const u = () => (s = (s * 48271) % 2147483647) / 2147483647;
let calls = 0, differ = {}, t0 = Date.now();
while (Date.now() - t0 < 25000) {
  const n = 20 + Math.floor(60 * u()), v = (f) => Array.from({ length: n }, (_, i) => f(i));
  const d = { X: v((i) => (u() < 0.5 ? i % 2 : u() < 0.5 ? 1 : 0)), Z: v(() => 5 * u()), C: v(() => 100 * u()), W: v(() => 3 + u()), G: v((i) => "abc"[i % 3]) };
  d.M = v((i) => d.X[i] + 0.1 * d.C[i] + 0.3 * d.X[i] * d.W[i] + u()); d.Y = v((i) => d.X[i] + d.M[i] * d.W[i] + u()); d.B = v((i) => (u() < 0.5 ? 1 : 0));
  const go = (name, f) => { const [a, b] = [N, O].map((L) => { L.setSeed(3); try { return JSON.stringify(f(L)); } catch (e) { return "E:" + e.message; } }); calls++; if (a !== b) (differ[name] ??= []).push([a.slice(0, 150), b.slice(0, 150)]); };
  const cov = ["", " + C", " + G", " + C * G", " + log(C)", " + Z + I(Z^2)", " + scale(C) + G"][Math.floor(u() * 7)];
  go("sobel", (L) => L.sobelTest(L.lm("M ~ X" + cov, d), L.lm("Y ~ X + M" + cov, d), { treat: "X", mediator: "M" }));
  go("carlo", (L) => L.mediationMonteCarlo(L.lm("M ~ X" + cov, d), L.lm("Y ~ X + M" + cov, d), { treat: "X", mediator: "M", nmc: 30 }));
  go("sobel glm", (L) => L.sobelTest(L.glm("B ~ X" + cov, d, { family: "binomial" }), L.lm("Y ~ X + B" + cov, d), { treat: "X", mediator: "B" }));
  go("moderated", (L) => L.moderatedMediation(L.lm("M ~ X * W" + cov, d), L.lm("Y ~ X * W + M * W" + cov, d), d, { treat: "X", mediator: "M", moderator: "W", nmc: 30 }));
  go("slopes", (L) => L.simSlopes(L.lm("Y ~ X * W" + cov, d), d, { pred: "X", modx: "W" }));
  go("slopes of a call", (L) => L.simSlopes(L.lm("Y ~ log(C) * W + X", d), d, { pred: "log(C)", modx: "W" }));
}
console.log(calls, Object.fromEntries(Object.entries(differ).map(([k, v]) => [k, v.length])), JSON.stringify(Object.values(differ).map((v) => v[0])));
const n = 20000, v = (f) => Array.from({ length: n }, (_, i) => f(i)), d = { X: v((i) => i % 2), C: v(u), G: v((i) => "abcdefgh"[i % 8]) };
d.M = v((i) => d.X[i] + d.C[i] + u()); d.Y = v((i) => d.M[i] + d.X[i] + u());
const [a, b, c] = ["M ~ X + C * G", "Y ~ X + M + C * G", "Y ~ X + I(M - C) + C * G"].map((f) => N.lm(f, d)), e = N.lm("I(M - C) ~ X", d);
let t = Date.now(); N.sobelTest(a, b, { treat: "X", mediator: "M" }); console.log("n 20000, sobelTest ms", Date.now() - t);
t = Date.now(); N.sobelTest(e, c, { treat: "X", mediator: "I(M - C)" }); console.log("with a call ms", Date.now() - t);
t = Date.now(); O.sobelTest(a, b, { treat: "X", mediator: "M" }); console.log("1.49.1 ms", Date.now() - t);
