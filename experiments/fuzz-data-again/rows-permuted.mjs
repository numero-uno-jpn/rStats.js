// node perm.mjs <fuzz> <lib> <fn> <from> <secs> [ids]: rows permuted, each failure with what the fit says
const [F, lib, fn, from, secs, ...ids] = process.argv.slice(2); process.chdir(F);
const { JsEngine } = await import(`${F}/src/engines.mjs`), { caseOf, makeCase } = await import(`${F}/src/cases.mjs`), { metaCase } = await import(`${F}/src/meta.mjs`);
const js = new JsEngine(lib); let n = 0; const out = [], t0 = Date.now();
const look = async (c) => { let b; try { b = await js.run(c); } catch { return; } const s = b.steps ?? b; n++; const m = await metaCase(c, s, js); for (const f of m.failures.filter((e) => e.name === "rows permuted")) { const st = s[f.step], v = Object.entries(st?.fields ?? {}).filter(([k]) => k.startsWith("se:")).map((e) => e[1]), e = Object.entries(st?.fields ?? {}).filter(([k]) => k.startsWith("est:")).map((q) => Math.abs(q[1]));
  out.push(`${c.id}${c.quirks.length ? "" : " PLAIN"} [${c.quirks.join("+")}] ${JSON.stringify(c.args).slice(0, 110)} | ${f.step} ${f.field} ${Number(f.expected).toPrecision(9)} vs ${Number(f.found).toPrecision(9)} | max se ${Math.max(...v).toPrecision(3)} max est ${Math.max(...e).toPrecision(3)} | ${Object.values(s).flatMap((q) => q.warnings ?? []).join("/").slice(0, 120)}`); } };
if (ids.length) for (const id of ids) await look(caseOf(id)); else for (let s = +from; Date.now() - t0 < +secs * 1000; s++) await look(makeCase(fn, s, s % 2 === 0));
console.log(`== ${fn} ${n} cases, ${out.length} change`); for (const o of out) console.log("  " + o); await js.stop();
