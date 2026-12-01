import { readFileSync, readdirSync, existsSync } from "node:fs";
const ROOT = "/Users/umetaninaoyuki/repos/EMUYN/rStats.js";
const fixtures = readdirSync(ROOT + "/test/fixtures").filter((f) => f.endsWith(".json"));
const base = fixtures.filter((f) => !/\.(mpmath|ref|scipy|mismatch)\.json$/.test(f)).map((f) => f.replace(/\.json$/, ""));
const extras = fixtures.filter((f) => /\.(mpmath|ref|scipy|mismatch)\.json$/.test(f));
const oracles = readdirSync(ROOT + "/oracle").filter((f) => f.endsWith(".R") && !f.startsWith("_"));
const produced = new Map(); const oracleOut = {};
for (const o of oracles) {
  const s = readFileSync(ROOT + "/oracle/" + o, "utf8");
  const names = new Set();
  for (const m of s.matchAll(/write_\w*fixture\w*\(\s*"([^"]+)"/g)) names.add(m[1]);
  for (const m of s.matchAll(/"\/out\/([\w.\-]+)\.json"/g)) names.add(m[1]);
  for (const m of s.matchAll(/file\.path\(\s*"\/out"\s*,\s*"([\w.\-]+)\.json"/g)) names.add(m[1]);
  for (const m of s.matchAll(/"([\w.\-]+)\.json"/g)) names.add(m[1]);
  // dynamic names
  const dyn = /write_\w*fixture\w*\(\s*(paste0?|sprintf|name|nm|n\b|f\b|fn)/.test(s) || /paste0\("\/out\//.test(s);
  oracleOut[o] = { names: [...names], dyn };
  for (const n of names) (produced.get(n) ?? produced.set(n, []).get(n)).push(o);
}
const noOracle = base.filter((b) => !produced.has(b));
const oracleNoFixture = Object.entries(oracleOut).filter(([o, v]) => !v.names.some((n) => base.includes(n)));
console.log("fixtures(base)", base.length, "extras", extras.length, "oracles", oracles.length);
console.log("fixtures with no oracle literal:", noOracle.length); console.log(noOracle.join(" "));
console.log("oracles producing no existing fixture (literal names):", oracleNoFixture.length);
for (const [o, v] of oracleNoFixture) console.log(" ", o, v.dyn ? "(dynamic names)" : "", v.names.slice(0, 5).join(","));
// mpmath/ref/scipy without base or script
for (const e of extras) { const b = e.replace(/\.(mpmath|ref|scipy|mismatch)\.json$/, ""); if (/\.mismatch\./.test(e)) console.log("MISMATCH FILE COMMITTED?", e); }
