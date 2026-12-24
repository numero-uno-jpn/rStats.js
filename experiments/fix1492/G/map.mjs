// Every exported function as a callback of map (and of a typed array's map), before and after: node map.mjs <before> <after>
import { pathToFileURL } from "node:url";
const [a, b] = await Promise.all(process.argv.slice(2, 4).map((p) => import(pathToFileURL(p).href)));
const enc = (k, v) => typeof v === "number" ? (Number.isFinite(v) && !Object.is(v, -0) ? v : `#${v}`) : ArrayBuffer.isView(v) ? Array.from(v) : v instanceof Map ? [...v] : typeof v === "function" ? "fn" : v;
const inputs = { numbers: () => [0.3, 0.7, 0.9], counts: () => [3, 5, 8], vectors: () => [[1, 2, 3, 5, 9], [2, 4, 4, 9, 11]], matrices: () => [[[2, 1], [1, 3]], [[4, 1], [1, 5]]], strings: () => ["y ~ x", "a"], typed: () => Float64Array.from([0.3, 0.7]) };
const run = (m, name, make) => { try { m.setSeed(1); const r = make().map(m[name]); return `ok ${JSON.stringify(ArrayBuffer.isView(r) ? Array.from(r) : r, enc)}`; } catch (e) { return `E ${e.message}`; } };
let ok = 0, total = 0; const changed = {};
for (const name of Object.keys(a)) {
  if (typeof a[name] !== "function" || /^[A-Z][a-z]+[A-Z]?.*(Error)$|^(setSeed)$/.test(name) || /^class\b/.test(String(a[name]))) continue;
  for (const [k, make] of Object.entries(inputs)) {
    total++;
    const x = run(a, name, make); if (!x.startsWith("ok")) continue;
    ok++;
    const y = run(b, name, make); if (x !== y) (changed[name] ??= []).push(`${k}: ${x.slice(0, 60)} -> ${y.slice(0, 160)}`);
  }
}
console.log(`${total} calls, ${ok} worked before, changed in ${Object.keys(changed).length} functions`);
for (const [n, l] of Object.entries(changed)) console.log(n, l[0]);
