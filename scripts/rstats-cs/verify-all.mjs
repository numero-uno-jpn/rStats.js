#!/usr/bin/env node
// rStats-CS A4 over many functions: runs verify-claims.mjs on chunks of the list in separate processes, so that a call
// that kills its process (a V8 fatal error such as "invalid table size", which a worker's heap limit does not catch)
// loses only its chunk; a failed chunk is run again one function at a time, and a function whose process still dies is
// recorded as crashed (its claims stay unverified, provenance llm). The chunk summaries are merged into
// spec/rstats-cs/generated/verify-summary.{json,md}.
//
//   node scripts/rstats-cs/verify-all.mjs --sample <file> [--chunk 40] [--tmp <dir>]
import { readFileSync, writeFileSync, existsSync, rmSync, readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const GEN = join(ROOT, "spec/rstats-cs/generated");
const argv = process.argv.slice(2);
const flag = (name, dflt) => { const i = argv.indexOf(`--${name}`); return i < 0 ? dflt : argv[i + 1]; };
const names = JSON.parse(readFileSync(flag("sample"), "utf8")).functions.map((f) => (typeof f === "string" ? f : f.name));
const chunk = Number(flag("chunk", "40"));
const tmp = flag("tmp");
for (const f of readdirSync(GEN)) if (/^verify-part-\d+\.(json|md)$/.test(f)) rmSync(join(GEN, f));

let part = 0;
const crashed = [];
const run = (list) => {
  const name = `verify-part-${String(++part).padStart(4, "0")}`;
  const args = [join(ROOT, "scripts/rstats-cs/verify-claims.mjs"), "--functions", list.join(","), "--summary-name", name];
  if (tmp) args.push("--tmp", tmp);
  const r = spawnSync(process.execPath, args, { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 28 });
  process.stdout.write(r.stdout.split("\n").filter((l) => /^\S+: bases/.test(l)).map((l) => `${l}\n`).join(""));
  return r.status === 0 && existsSync(join(GEN, `${name}.json`));
};
for (let i = 0; i < names.length; i += chunk) {
  const list = names.slice(i, i + chunk);
  if (run(list)) continue;
  console.log(`chunk ${i}-${i + list.length - 1} failed; one by one`);
  for (const n of list) if (!run([n])) { crashed.push(n); console.log(`${n}: CRASHED (process died)`); }
}

const results = readdirSync(GEN).filter((f) => /^verify-part-\d+\.json$/.test(f)).sort()
  .flatMap((f) => JSON.parse(readFileSync(join(GEN, f), "utf8")).results);
const totals = {};
for (const r of results) for (const c of r.claims) {
  const t = (totals[c.kind] ??= { verified: 0, refuted: 0, unverifiable: 0 });
  t[c.outcome]++;
}
writeFileSync(join(GEN, "verify-summary.json"), `${JSON.stringify({ functions: results.length, crashed, totals, results }, null, 1)}\n`);
const md = ["| claim kind | verified | refuted | unverifiable |", "|---|---:|---:|---:|",
  ...Object.entries(totals).map(([k, t]) => `| ${k} | ${t.verified} | ${t.refuted} | ${t.unverifiable} |`), "",
  `Crashed (process died): ${crashed.join(", ") || "none"}`, "", "Refuted:", "",
  ...results.flatMap((r) => r.claims.filter((c) => c.outcome === "refuted").map((c) => `- ${r.name} ${c.kind} ${c.path ?? ""}${c.expression ? ` (${c.expression})` : ""}: ${c.note}`))];
writeFileSync(join(GEN, "verify-summary.md"), `${md.join("\n")}\n`);
for (const f of readdirSync(GEN)) if (/^verify-part-\d+\.(json|md)$/.test(f)) rmSync(join(GEN, f));
console.log(md.slice(0, Object.keys(totals).length + 4).join("\n"));
