// The differences between the recorded results of the old code (test/fixtures/precleanroom-bits.json, before a group
// is settled) and the current code, per case and field, for the clean-room rewrite of 2026-12
// (experiments/precleanroom-log.md). The JSON goes to the file given (for scripts/mpmath/precleanroom_<group>.py), a
// count per field to stderr.
//
//   npx tsx scripts/precleanroom-diff.ts G1 <out.json>
//
// Written for rStats.js.
import { readFileSync, writeFileSync } from "node:fs";
import { outcome, precleanroomCases } from "../test/helpers/precleanroomCases.ts";
const group = process.argv[2] ?? "G1";
const rec = JSON.parse(readFileSync(new URL("../test/fixtures/precleanroom-bits.json", import.meta.url), "utf8")).groups[group].results;
const h = (s: string) => (s === "NaN" ? NaN : Buffer.from(s, "hex").readDoubleBE(0));
const diffs: any[] = [];
for (const c of precleanroomCases().filter((c) => c.group === group)) {
  const got: any = outcome(c.run), old = rec[c.name];
  if (JSON.stringify(got) === JSON.stringify(old)) continue;
  if (got?.$error || old?.$error) { diffs.push({ name: c.name, field: "error", old: JSON.stringify(old).slice(0, 120), new: JSON.stringify(got).slice(0, 120), rel: Infinity }); continue; }
  for (const k of Object.keys(old)) if (got[k] !== old[k]) {
    const a = h(old[k]), b = h(got[k]);
    const rel = Number.isFinite(a) && Number.isFinite(b) ? Math.abs(a - b) / Math.max(Math.abs(a), Math.abs(b), 1e-300) : Infinity;
    diffs.push({ name: c.name, field: k, old: String(a), new: String(b), rel: Number.isFinite(rel) ? rel : "inf" });
  }
}
writeFileSync(process.argv[3] ?? "/dev/stdout", JSON.stringify(diffs));
const by: Record<string, { n: number; big: number; max: number }> = {};
for (const d of diffs) { const key = d.name.split(" ")[0] + "." + d.field; const e = (by[key] ??= { n: 0, big: 0, max: 0 }); e.n++; if (d.rel > 1e-14) e.big++; e.max = Math.max(e.max, d.rel); }
console.error(diffs.length, "differences");
for (const [k, v] of Object.entries(by).sort((a, b) => b[1].big - a[1].big)) console.error(k.padEnd(24), v.n, "big", v.big, "max", v.max.toExponential(2));
