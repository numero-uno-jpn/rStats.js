// node compare.mjs <fits.jsonl> <bundle.mjs> [<bundle.mjs> ...]: the fits of fits.R against bundles of rStats.js
import { readFileSync } from "node:fs";
const rows = readFileSync(process.argv[2], "utf8").trim().split("\n").map((l) => JSON.parse(l.replace(/\bNA\b|\bNaN\b/g, "null")));
for (const lib of process.argv.slice(3)) {
  const R = await import(lib), t = { all: 0, direct: 0, rWarned: 0, compared: 0, equal: 0, off: [] };
  for (const [i, c] of rows.entries()) {
    t.all++; let f, p;
    try { f = R.loess("y ~ x", { x: c.x, y: c.y }, { span: c.span, cell: c.cell, degree: c.degree, family: c.family, weights: c.w }); p = R.predictLoess(f, c.at).fit; } catch (e) { t.off.push([i, e.message]); continue; }
    if (f.surface === "direct" || (f.warnings ?? []).some((w) => /direct/.test(w))) { t.direct++; continue; }
    if (c.warned) { t.rWarned++; continue; }
    t.compared++;
    const scale = Math.max(...c.y) - Math.min(...c.y), d = Math.max(...f.fitted.map((v, k) => Math.abs(v - c.fitted[k])), ...p.map((v, k) => (c.pred[k] === null ? 0 : Math.abs(v - c.pred[k])))) / scale;
    if (d < 1e-9) t.equal++; else t.off.push([i, d, c.family, c.degree, c.span, c.cell, c.x.length]);
  }
  const off = t.off; t.off = off.length; console.log(lib.split("/").slice(-2).join("/"), JSON.stringify(t)); console.log(off.sort((a, b) => b[1] - a[1]).slice(0, 6).map(String).join("\n"));
}
