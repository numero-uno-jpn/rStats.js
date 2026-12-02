import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
const ROOT = "/Users/umetaninaoyuki/repos/EMUYN/rStats.js";
const db = [];
for (const f of readdirSync(ROOT + "/differences/entries")) { const j = JSON.parse(readFileSync(ROOT + "/differences/entries/" + f, "utf8")); for (const e of j.entries) db.push({ id: e.id, functions: e.functions ?? [], rFunctions: e.rFunctions ?? [], text: (e.text?.en ?? "") + " " + (e.notes ?? ""), file: f, paths: e.links?.paths ?? [] , evidence: e.evidence}); }
console.log("db entries", db.length, "files", readdirSync(ROOT + "/differences/entries").length);
const tests = readdirSync(ROOT + "/test").filter((f) => f.endsWith(".test.ts"));
const sites = [];
for (const f of tests) {
  const lines = readFileSync(ROOT + "/test/" + f, "utf8").split("\n");
  lines.forEach((l, i) => {
    if (!/knownDifference|substitute\s*[:(]/.test(l) || /^\s*(\/\/|\*)/.test(l)) return;
    // find nearest preceding name: "xxx"
    let name; for (let k = i; k >= Math.max(0, i - 40); k--) { const m = lines[k].match(/name:\s*["'`]([^"'`]+)["'`]/); if (m) { name = m[1]; break; } }
    if (!name) for (let k = i; k < Math.min(lines.length, i + 40); k++) { const m = lines[k].match(/name:\s*["'`]([^"'`]+)["'`]/); if (m) { name = m[1]; break; } }
    // reasons: string literals in the next ~25 lines that look like reasons
    const win = lines.slice(i, i + 25).join("\n");
    const reasons = [...win.matchAll(/(?:return|\?|:|reason:)\s*["'`]([^"'`]{15,})["'`]/g)].map((m) => m[1]);
    sites.push({ file: f, line: i + 1, name, kind: /substitute/.test(l) ? "substitute" : "knownDifference", reasons: [...new Set(reasons)].slice(0, 4), text: l.trim().slice(0, 140) });
  });
}
const fnOf = (n) => (n ?? "").replace(/^htest_/, "").replace(/_.*$/, "");
for (const s of sites) {
  const fn = fnOf(s.name);
  const hits = db.filter((e) => e.functions.includes(fn) || e.functions.includes(s.name) || new RegExp("`" + fn + "`|\\b" + fn + "\\(").test(e.text));
  const pathHits = db.filter((e) => e.paths.some((p) => p.includes(s.file)) || JSON.stringify(e.evidence).includes(s.file));
  s.db = hits.map((e) => e.id); s.dbPath = pathHits.map((e) => e.id);
}
writeFileSync("kd.json", JSON.stringify(sites, null, 1));
for (const s of sites) console.log(`${s.file}:${s.line} [${s.kind}] ${s.name} -> db:${s.db.slice(0,6).join(",")}${s.db.length>6?"…":""} path:${s.dbPath.join(",")} | ${s.reasons.map(r=>r.slice(0,90)).join(" || ")}`);
