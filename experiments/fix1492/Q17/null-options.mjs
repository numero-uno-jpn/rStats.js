// null in the place of the options: every export with some first arguments, now against before, and against no options.
// node null-options.mjs <now> <before>
setTimeout(() => process.exit(9), 100000).unref();
const N = await import(process.argv[2]), O = await import(process.argv[3]);
for (const L of [N, O]) L.setWarningHandler(() => {});
const x = [3.1, 4.2, 5.9, 1.3, 2.2, 7.7, 4.9, 6.1], y = [2, 4.5, 5, 1, 2.5, 8, 5.5, 6], g = ["a", "b", "a", "b", "a", "b", "a", "b"], m = [[5, 3], [2, 9]];
const d = { y, x, g }, k3 = [1, 2, 3, 1, 2, 3, 1, 2];
const firsts = [[x], [x, y], [x, g], [m], [[x, y]], [x, y, k3], ["y ~ x", d], ["y ~ g", d], [5], [0.3], [5, 10], [0.3, 5], [0.3, 5, 2], [d], ["~ x", d]];
for (const f of ["lm", "aov"]) for (const a of ["y ~ x", "y ~ g"]) firsts.push([(L) => L[f](a, d)]);
const skip = /^(set|resetWarn|withWarn)|Seed|Handler|write|read/;
const call = (L, f, args) => { try { L.setSeed(1); const r = L[f](...args.map((a) => (typeof a === "function" ? a(L) : structuredClone(a)))); return JSON.stringify(r, (_, v) => (typeof v === "number" && !Number.isFinite(v) ? String(v) : typeof v === "function" ? "fn" : v)) ?? "undefined"; } catch (e) { return "E:" + e.message; } };
const c = { calls: 0, rawBefore: 0, rawNow: 0, valueChanged: 0, valueLost: 0, asNoOptions: 0 }, out = [], raw = {};
for (const f of Object.keys(N)) {
  if (typeof N[f] !== "function" || typeof O[f] !== "function" || skip.test(f) || /^class/.test(String(N[f]))) continue;
  const t0 = Date.now();
  for (const a of firsts) {
    if (Date.now() - t0 > 400) break;
    const now = call(N, f, [...a, null]), was = call(O, f, [...a, null]); c.calls++;
    const isRaw = (s) => /^E:(Cannot read|null is not|Cannot use 'in')/.test(s);
    if (isRaw(was)) c.rawBefore++;
    if (isRaw(now)) { c.rawNow++; (raw[f] ??= []).push(a.length); }
    if (!was.startsWith("E:") && now !== was) { now.startsWith("E:") ? c.valueLost++ : c.valueChanged++; out.push(`${f}/${a.length}: ${was.slice(0, 70)} -> ${now.slice(0, 90)}`); }
    if (was.startsWith("E:") && !now.startsWith("E:")) { if (now === call(N, f, a)) c.asNoOptions++; else out.push(`${f}/${a.length}: now ${now.slice(0, 80)} but without options ${call(N, f, a).slice(0, 80)}`); }
  }
}
console.log(JSON.stringify(c)); console.log(out.slice(0, 30).join("\n")); console.log("raw left:", Object.keys(raw).length, Object.keys(raw).slice(0, 60).join(" "));
process.exit(0);
