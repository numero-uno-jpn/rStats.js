// The consumers of test/fix1492-q3-origins.shared.ts at every origin: node table.mjs <library bundle> <bundle of the shared file> [seeds] [filter] [n] [span]
const L = await import(process.argv[2]), T = await import(process.argv[3]);
const [seeds, filter, n, span] = [+(process.argv[4] ?? 1), process.argv[5] ?? "", +(process.argv[6] ?? 120), +(process.argv[7] ?? 30)];
L.setWarningHandler(() => {});
const worst = {};
for (let s = 1; s <= seeds; s++) { const d = T.sample(s, n, span);
  for (const c of T.CASES) { const id = `${c.fn} ${c.formula} ${JSON.stringify(c.options ?? {})}`; if (!id.includes(filter)) continue;
    const base = T.consumers(L, c, d, { shift: 0, unit: 1 });
    for (const [k, v] of Object.entries(base)) if (typeof v === "string") console.log(id, "at 0:", k, v);
    for (const m of T.MOVES) { const at = T.consumers(L, c, d, m); for (const k of Object.keys(base)) { const e = T.apart(base[k], at[k] ?? "missing"); const key = `${id} | ${k}`; ((worst[key] ??= {})[`${m.shift || "x" + m.unit}`] ??= []).push(e); } } } }
let bad = 0, all = 0;
for (const [k, v] of Object.entries(worst)) { all++; const t = Object.entries(v).map(([m, e]) => [m, Math.max(...e)]).filter(([, e]) => e > 1e-6); if (t.length) { bad++; console.log(k, t.map(([m, e]) => `${m}: ${e.toExponential(1)}`).join("  ")); } }
console.log(bad, "of", all, "rows apart by more than 1e-6");
