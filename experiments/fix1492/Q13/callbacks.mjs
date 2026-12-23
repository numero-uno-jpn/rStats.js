// Every exported function as the callback of an array's map, a Map's forEach and a Set's forEach, against f(x):
// node callbacks.mjs <bundle now> <bundle 1.49.1>
setTimeout(() => process.exit(9), 100000).unref();
const N = await import(process.argv[2]), O = await import(process.argv[3]);
const say = console.log; console.warn = console.log = () => {};
const a = [1.2, 3.4, 2.2, 5.1, 4.4, 3.9, 2.8], b = [2.1, 3.3, 4.7, 1.9, 3.8, 2.6, 5.2], c = [0.2, 0.9, 1.4, 2.2, 0.7, 1.1, 1.9];
const kinds = {
  numbers: [2, 3, 5], probabilities: [0.2, 0.4, 0.7], samples: [a, b, c], groups: [[a, b], [b, a.slice(1)], [c, a, b]],
  matrices: [[[3, 5, 2], [4, 1, 7], [2, 6, 8]], [[1, 5, 2], [4, 3, 7], [2, 6, 5]], [[9, 5, 2], [4, 3, 7], [5, 6, 5]]],
  tables: [[[8, 2], [3, 9]], [[5, 4], [2, 8]], [[7, 1], [3, 6]]], zeroOne: [[0, 1, 1, 0, 1, 0, 1], [1, 1, 0, 0, 1, 0, 1], [0, 0, 1, 0, 1, 1, 1]],
};
const text = (v) => JSON.stringify(v, (k, q) => (k === "dataName" ? undefined : typeof q === "number" && !Number.isFinite(q) ? String(q) : typeof q === "function" ? "f" : q));
const one = (L, f) => { L.setSeed?.(1); try { return text(f()) ?? "undefined"; } catch (e) { return "ERR " + String(e.message).slice(0, 90); } };
const forms = {
  array: (L, n, v) => v.map((...z) => one(L, () => L[n](...z))),
  map: (L, n, v) => { const o = []; new Map(v.map((x, i) => ["k" + i, x])).forEach((...z) => o.push(one(L, () => L[n](...z)))); return o; },
  set: (L, n, v) => { const o = []; new Set(v).forEach((...z) => o.push(one(L, () => L[n](...z)))); return o; },
};
const skip = /^(setSeed|RNG|set[A-Z]|gammainc$|pgamma$|ppois$|qgamma$|fisherTest$|sample|r[a-z]+$|get|restore)/;
const list = {}; let calls = 0;
for (const n of Object.keys(N)) {
  if (typeof N[n] !== "function" || /^[A-Z]/.test(n) || skip.test(n)) continue;
  for (const [k, v] of Object.entries(kinds)) {
    const t = Date.now();
    const base = v.map((x) => one(N, () => N[n](x)));
    if (Date.now() - t > 1500) { (list.slow ??= []).push(n); break; }
    for (const [form, run] of Object.entries(forms)) {
      const now = run(N, n, v), was = typeof O[n] === "function" ? run(O, n, v) : now; calls += 3;
      const right = (r) => r.every((x, i) => x === base[i] || (x.startsWith("ERR") && base[i].startsWith("ERR")));
      if (right(now)) continue;
      const error = now.some((x, i) => x.startsWith("ERR") && !base[i].startsWith("ERR"));
      const other = now.some((x, i) => !x.startsWith("ERR") && x !== base[i]);
      const key = `${form}: ${other ? (base[0].startsWith("ERR") ? "a value where f(x) is an error" : "ANOTHER VALUE THAN f(x)") : "error"}${error && !other ? (right(was) ? ", RIGHT IN 1.49.1" : ", not right in 1.49.1 either") : ""}`;
      ((list[key] ??= {})[n] ??= []).push(k);
    }
  }
}
say(calls);
for (const [k, v] of Object.entries(list)) say("==", k, Array.isArray(v) ? v.join(" ") : Object.entries(v).map(([n, q]) => `${n}(${q.map((s) => s.slice(0, 3))})`).join(" "));
