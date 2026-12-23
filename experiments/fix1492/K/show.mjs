// A shorter view of findings.jsonl: node show.mjs <out> [--kind A] [--case re] [--min rel] [--all]: one line per case, kind and function.
// known.txt holds what was already sorted (see README.md): it is left out unless --all; --write-known writes it from this run.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
const [out, ...a] = process.argv.slice(2), o = (n, d) => { const i = a.indexOf(`--${n}`); return i < 0 ? d : a[i + 1]; };
const file = new URL("known.txt", import.meta.url), key = (f) => `${f.case}|${f.kind}|${f.variant}|${f.fn}`;
let F = readFileSync(`${out}/findings.jsonl`, "utf8").split("\n").filter(Boolean).map(JSON.parse); const g = new Map(), keys = new Set(F.map(key));
if (a.includes("--write-known")) { writeFileSync(file, [...keys].sort().join("\n") + "\n"); console.log(`${keys.size} written to known.txt`); process.exit(); }
if (!a.includes("--all") && existsSync(file)) {
  const known = readFileSync(file, "utf8").split("\n").filter(Boolean), K = new Set(known), done = JSON.parse(readFileSync(`${out}/coverage.json`, "utf8")).checked, ran = new Set(Object.keys(done).map((k) => k.split("/")[0])), gone = known.filter((k) => ran.has(k.split("|")[0]) && !keys.has(k));
  F = F.filter((f) => !K.has(key(f))); console.log(`${F.length} findings not in known.txt (${keys.size - new Set(F.map(key)).size} known ones left out, ${gone.length} known ones no longer found)`);
}
for (const f of F) { if (o("kind") && !o("kind").includes(f.kind)) continue; if (!a.includes("--all") && f.kind === "C" && (f.path === "error" ? /missing|finite|NA\/NaN|negative|positive|0 or 1/ : /^\.warnings$|forest|studies/.test(f.path + f.fn) && f.n < 3 || f.fn === "forestPlotData")) continue; // refused, or a warning more
  if (o("case") && !new RegExp(o("case")).test(f.case)) continue; if (f.rel !== "Infinity" && f.rel < Number(o("min", 0))) continue; const k = `${f.case}|${f.kind}|${f.variant.replace(/[*+/(].*| (NaN|null|"").*| row.*/, "")}`; (g.get(k) ?? g.set(k, []).get(k)).push(f); }
const s = (v) => typeof v === "number" ? Number(v.toPrecision(5)) : String(v).replace(/\s+/g, " ").slice(0, 90);
for (const [k, l] of g) { const fns = new Map(); for (const f of l) { const e = fns.get(f.fn); if (!e || (f.rel !== "Infinity" && (e.rel === "Infinity" || f.rel > e.rel))) fns.set(f.fn, f); }
  const seen = new Map(); for (const f of fns.values()) { const sig = `${f.path === "error" ? f.got : f.path.split(".").at(-1)}`; (seen.get(sig) ?? seen.set(sig, []).get(sig)).push(f); }
  console.log(k, `[${[...new Set(l.map((f) => f.variant.replace(k.split("|")[2], "")))].join(" ").slice(0, 80)}]`); for (const [, fs] of seen) { const f = fs[0]; console.log(`   ${fs.map((x) => x.fn).slice(0, 7).join(",")}${fs.length > 7 ? ` +${fs.length - 7}` : ""} :: ${f.variant} ${f.path} ${s(f.expected)} -> ${s(f.got)} ${f.rel === "Infinity" ? "" : `r${s(f.rel)}`} (${f.n}/${f.of ?? 1})`); } }
