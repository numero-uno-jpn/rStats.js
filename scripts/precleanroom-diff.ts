// The differences between the recorded results of the old code (test/fixtures/precleanroom-bits.json, before a group
// is settled) and the current code, per case and leaf of the result (a field, an index, or a path of both), for the
// clean-room rewrite of 2026-12 (experiments/precleanroom-log.md). The JSON goes to the file given (for
// scripts/mpmath/precleanroom_<group>.py), a count per case prefix to stderr.
//
//   npx tsx scripts/precleanroom-diff.ts G1 <out.json>
//
// Written for rStats.js.
import { readFileSync, writeFileSync } from "node:fs";
import { outcome, precleanroomCases } from "../test/helpers/precleanroomCases.ts";

const group = process.argv[2] ?? "G1";
const rec = JSON.parse(readFileSync(new URL("../test/fixtures/precleanroom-bits.json", import.meta.url), "utf8")).groups[group].results;
const isBits = (s: unknown): s is string => typeof s === "string" && (s === "NaN" || /^[0-9a-f]{16}$/.test(s));
const h = (s: string): number => (s === "NaN" ? NaN : Buffer.from(s, "hex").readDoubleBE(0));

/** The leaves of a serialized result, keyed by their path */
function leaves(v: unknown, path = "", out = new Map<string, unknown>()): Map<string, unknown> {
  if (Array.isArray(v)) v.forEach((x, i) => leaves(x, `${path}[${i}]`, out));
  else if (v !== null && typeof v === "object" && !("$error" in (v as object))) {
    for (const [k, x] of Object.entries(v as object)) leaves(x, path ? `${path}.${k}` : k, out);
  } else out.set(path, v);
  return out;
}

interface Diff {
  name: string;
  field: string;
  old: string;
  new: string;
  rel: number | "inf";
}
const diffs: Diff[] = [];
for (const c of precleanroomCases().filter((c) => c.group === group)) {
  const got = outcome(c.run);
  const old = rec[c.name];
  if (JSON.stringify(got) === JSON.stringify(old)) continue;
  const a = leaves(old);
  const b = leaves(got);
  for (const k of new Set([...a.keys(), ...b.keys()])) {
    const x = a.get(k);
    const y = b.get(k);
    if (JSON.stringify(x) === JSON.stringify(y)) continue;
    if (isBits(x) && isBits(y)) {
      const u = h(x);
      const w = h(y);
      const rel = Number.isFinite(u) && Number.isFinite(w) ? Math.abs(u - w) / Math.max(Math.abs(u), Math.abs(w), 1e-300) : Infinity;
      diffs.push({ name: c.name, field: k, old: String(u), new: String(w), rel: Number.isFinite(rel) ? rel : "inf" });
    } else diffs.push({ name: c.name, field: k, old: JSON.stringify(x), new: JSON.stringify(y), rel: "inf" });
  }
}
writeFileSync(process.argv[3] ?? "/dev/stdout", JSON.stringify(diffs));
const by: Record<string, { n: number; big: number; max: number }> = {};
for (const d of diffs) {
  const key = d.name.split(" ")[0] + (d.field.includes("[") ? "" : `.${d.field}`);
  const e = (by[key] ??= { n: 0, big: 0, max: 0 });
  e.n++;
  const r = d.rel === "inf" ? Infinity : d.rel;
  if (r > 1e-14) e.big++;
  e.max = Math.max(e.max, r);
}
console.error(diffs.length, "differences");
for (const [k, v] of Object.entries(by).sort((a, b) => b[1].big - a[1].big)) console.error(k.padEnd(24), v.n, "big", v.big, "max", v.max.toExponential(2));
