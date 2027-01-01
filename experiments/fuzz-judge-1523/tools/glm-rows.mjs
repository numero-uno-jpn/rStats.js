// glmConfint on small data with separated groups: NaN limits, limits that depend on the order of the rows, and the
// limits that differ between two bundles. node glm-rows.mjs <before.mjs> <after.mjs> <family> <seconds> [seed]
const [before, after, family, secs, seed = "1"] = process.argv.slice(2);
const A = await import(before), B = await import(after);
for (const R of [A, B]) R.setWarningHandler?.(() => {});
let s = Number(seed) * 7919 + 13;
const u = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
const count = { data: 0, limits: 0, nanBefore: 0, nanAfter: 0, orderBefore: 0, orderAfter: 0, changed: 0 }, ms = [0, 0], shown = [];
const limits = (R, d, k) => {
  const t = performance.now(), f = R.glm("y ~ x1 + g", d, { family }), q = R.glmConfint(f);
  ms[k] += performance.now() - t;
  return f.coefNames.flatMap((_, i) => [q.lower[i], q.upper[i]]);
};
const same = (a, b) => Object.is(a, b) || Math.abs(a - b) <= 1e-5 * (1 + Math.abs(a));
for (const end = Date.now() + secs * 1000; Date.now() < end; ) {
  const n = 8 + Math.floor(u() * 10), rate = [0, 0.1, 0.5, 1.5].sort(() => u() - 0.5);
  const g = Array.from({ length: n }, (_, i) => "abcd"[i < 4 ? i : Math.floor(u() * 4)]);
  const x1 = g.map(() => Math.round(500 + 150 * (u() - 0.5)) / 100);
  const y = g.map((v) => { const m = rate["abcd".indexOf(v)]; return family === "binomial" ? +(u() < Math.min(1, m)) : Math.floor(-Math.log(1 - u()) * m + u() * m); });
  if (y.every((v) => v === y[0])) continue;
  const d = { x1, g, y }, o = y.map((_, i) => i).sort(() => u() - 0.5), e = Object.fromEntries(Object.entries(d).map(([k, v]) => [k, o.map((i) => v[i])]));
  let r;
  try { r = [limits(A, d, 0), limits(B, d, 1), limits(A, e, 0), limits(B, e, 1)]; } catch { continue; }
  count.data++;
  r[0].forEach((_, i) => {
    const [a, b, a2, b2] = r.map((v) => v[i]);
    count.limits++;
    count.nanBefore += Number.isNaN(a); count.nanAfter += Number.isNaN(b);
    count.orderBefore += !same(a, a2); count.orderAfter += !same(b, b2);
    const bad = Number.isNaN(b) || !same(b, b2);
    if (!same(a, b)) count.changed++;
    if ((bad || (!same(a, b) && !Number.isNaN(a))) && shown.length < 6) shown.push(`${i % 2 ? "hi" : "lo"}${i >> 1} ${a} | ${b} | rows permuted ${a2} | ${b2} ${JSON.stringify(d)}`);
  });
}
console.log(family, seed, JSON.stringify(count), "ms", ms.map(Math.round).join(" "));
for (const l of shown) console.log("  " + l);
